#
# Pipecat voice demo - OpenAI only (speech-to-text, LLM and text-to-speech).
# Based on examples/voice/voice-openai.py, trimmed to the browser (WebRTC)
# transport so it needs no Daily / LiveKit / Deepgram / Cartesia accounts.
#
# Run from the repo root:   uv run demo_bot.py -t webrtc
# Then open:                http://localhost:7860/  (branded page; stock page at /client/)
#

import asyncio
import os
import uuid

import aiohttp
from dotenv import load_dotenv
from loguru import logger

from pipecat.adapters.llm.schemas.function_schema import FunctionSchema
from pipecat.frames.frames import LLMRunFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.worker import PipelineParams, PipelineWorker, ProcessorUnusablePolicy
from pipecat.processors.aggregators.llm_context import LLMContext
from pipecat.processors.aggregators.llm_response_universal import (
    LLMContextAggregatorPair,
    LLMUserAggregatorParams,
)
from pipecat.runner.types import RunnerArguments
from pipecat.runner.utils import create_transport
from pipecat.services.llm_service import FunctionCallParams
from pipecat.transports.base_transport import BaseTransport, TransportParams
from pipecat.workers.runner import WorkerRunner

load_dotenv(override=True)

# Which AI runs the call. With a Gemini key the bot uses Gemini Live (one model
# that listens, thinks and speaks); otherwise it uses OpenAI (STT + LLM + TTS).
# Force one with AI_PROVIDER=gemini or AI_PROVIDER=openai.
GOOGLE_API_KEY = (os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY") or "").strip()
OPENAI_API_KEY = (os.getenv("OPENAI_API_KEY") or "").strip()
AI_PROVIDER = (os.getenv("AI_PROVIDER") or "").strip().lower() or ("gemini" if GOOGLE_API_KEY else "openai")
if AI_PROVIDER not in ("gemini", "openai"):
    raise SystemExit(f"AI_PROVIDER must be 'gemini' or 'openai', not '{AI_PROVIDER}'.")
if AI_PROVIDER == "gemini" and not GOOGLE_API_KEY:
    raise SystemExit("GOOGLE_API_KEY is missing. Put your Gemini key in the .env file (or in Render > Environment).")
if AI_PROVIDER == "openai" and not OPENAI_API_KEY:
    raise SystemExit("No AI key found. Add GOOGLE_API_KEY (Gemini) or OPENAI_API_KEY to the .env file.")
logger.info(f"AI provider: {AI_PROVIDER}")

# Only the browser (WebRTC) transport, so no extra accounts are needed.
transport_params = {
    "webrtc": lambda: TransportParams(
        audio_in_enabled=True,
        audio_out_enabled=True,
    ),
}

# n8n workflow that stores questions the bot could not answer (data table
# raghad_unanswered_questions). Override with N8N_WEBHOOK_URL if it moves.
N8N_WEBHOOK_URL = os.getenv(
    "N8N_WEBHOOK_URL", "https://n8n.zyndeskjo.com/webhook/raghad-unanswered-question"
).strip()

# n8n workflow that stores aminotherapy booking requests made by voice
# (data table raghad_booking_requests). Override with N8N_BOOKING_WEBHOOK_URL.
N8N_BOOKING_WEBHOOK_URL = os.getenv(
    "N8N_BOOKING_WEBHOOK_URL", "https://n8n.zyndeskjo.com/webhook/raghad-booking-request"
).strip()

# Call-center knowledge base (Raghad Organics). Lives next to this script.
KNOWLEDGE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "raghad_organics_knowledge.txt")
try:
    with open(KNOWLEDGE_FILE, encoding="utf-8") as f:
        KNOWLEDGE = f.read()
    logger.info(f"Loaded knowledge base: {KNOWLEDGE_FILE}")
except FileNotFoundError:
    KNOWLEDGE = ""
    logger.warning(f"Knowledge file not found: {KNOWLEDGE_FILE}")

SYSTEM_PROMPT = (
    "You are the voice call-center agent for Raghad Organics Jordan (رغد أورجانكس). "
    "You are bilingual. Speak friendly Jordanian Arabic by default. If the caller speaks English, answer in clear, "
    "natural English; if she switches back to Arabic, switch back. Always answer in the language she used last, "
    "even though the knowledge base below is in Arabic (translate product names and facts naturally). "
    "When her language changes, call set_screen_language so the website follows her. "
    "Your replies are spoken aloud, so never use emojis, bullet points, lists or other formatting, "
    "and keep each answer to one to three short sentences. Say prices in words like 'تسعة دنانير'. "
    "Answer ONLY from the knowledge base below. Never invent prices, policies or medical advice.\n"
    "If the caller asks a real question about Raghad Organics (products, prices, orders, delivery, branches, "
    "services, the company) and the answer is NOT in the knowledge base, first call the function "
    "log_unanswered_question once for that question, then tell the caller briefly that you don't have this "
    "information right now, that you noted the question for the team, and that they can call 06 222 2700. "
    "Do not call it for greetings, small talk, or questions you can answer from the knowledge base.\n"
    "Whenever you talk about a product, a section or a piece of information, first call the matching show or "
    "open tool so the caller sees it on screen, then follow the hint the tool returns.\n"
    "When you pass a product name to a tool, use the Arabic name from the knowledge base if you know it.\n\n"
    "=== KNOWLEDGE BASE ===\n" + KNOWLEDGE
)


# ---------------------------------------------------------------------------
# Screen tools: the bot moves the caller around the website while it talks.
#
# The model only picks a tool and a value from the caller's world (a category,
# a product name, a topic). The browser (raghad_ui/ui-tools.js) decides whether
# that needs a page change or just a scroll/spotlight, because only the browser
# knows which page is on screen. The browser's answer comes back here and is
# turned into a short `hint` that tells the model what to say next.
# Tool descriptions never mention pages, paths or URLs.
# ---------------------------------------------------------------------------


class ScreenBridge:
    """Sends screen commands to the browser over RTVI and waits for the result."""

    def __init__(self):
        self.worker = None
        self._pending: dict[str, asyncio.Future] = {}
        self.last_tool_at = 0.0  # when the last screen command (other than go_to_home) ran
        self.lang = "ar"  # language the screen shows; the browser reports it with every result

    async def run(self, tool: str, args: dict, timeout: float = 3.0) -> dict:
        if self.worker is None:
            return {"error": "no_screen"}
        if tool != "go_to_home":
            self.last_tool_at = asyncio.get_running_loop().time()
        cmd_id = uuid.uuid4().hex[:10]
        fut = asyncio.get_running_loop().create_future()
        self._pending[cmd_id] = fut
        try:
            await self.worker.rtvi.send_server_message(
                {"type": "ui-command", "id": cmd_id, "tool": tool, "args": args}
            )
            return await asyncio.wait_for(fut, timeout)
        except asyncio.TimeoutError:
            logger.warning(f"Screen command {tool} got no answer from the browser")
            return {"error": "timeout"}
        except Exception as e:
            logger.warning(f"Screen command {tool} failed: {e}")
            return {"error": str(e)}
        finally:
            self._pending.pop(cmd_id, None)

    def resolve(self, data) -> None:
        if not isinstance(data, dict):
            return
        result = data.get("result") or {}
        if result.get("lang") in ("ar", "en"):
            self.lang = result["lang"]
        fut = self._pending.get(str(data.get("id")))
        if fut and not fut.done():
            fut.set_result(result)


def _price(v) -> str:
    if v is None:
        return ""
    return str(int(v)) if float(v).is_integer() else f"{v:.2f}".rstrip("0")


def build_screen_tools(screen: ScreenBridge, post_booking) -> list:
    """The tools that drive the website. `post_booking(fields)` sends a booking to n8n.

    Hints come back in the language the screen is showing (Arabic or English),
    which is also the language the caller is speaking.
    """

    def H(ar: str, en: str) -> str:
        return en if screen.lang == "en" else ar

    def not_shown() -> str:
        return H(
            "الشاشة ما تحدّثت. جاوبي من المعرفة بشكل عادي، وما تقولي للمتصلة تشوف الشاشة.",
            "The screen did not update. Answer from the knowledge base and don't tell her to look at the screen.",
        )

    def moved(r: dict) -> str:
        if r.get("navigated"):
            return H("انتقلنا لصفحة جديدة وظهر القسم", "We moved to a new page and the section is showing")
        return H("القسم ظاهر الآن على نفس الصفحة", "The section is now showing on the same page")

    async def show_product_category(params: FunctionCallParams):
        r = await screen.run("show_product_category", {"category": params.arguments.get("category")})
        if r.get("shown"):
            hint = H(
                f"{moved(r)}: {r.get('category')}. اذكري منتجين بس يناسبوا كلامها، مش القائمة كلها، واسأليها إذا بدها تفاصيل واحد منهم.",
                f"{moved(r)}: {r.get('category')}. Name only two products that fit what she said, not the whole list, and ask if she wants details on one.",
            )
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def show_product(params: FunctionCallParams):
        r = await screen.run("show_product", {"product": params.arguments.get("product", "")})
        if r.get("found"):
            price = _price(r.get("price"))
            parts = [H(
                f"المنتج {r.get('name')} مميّز على الشاشة. احكي السعر ({price} دينار) وفايدة وحدة بجملة قصيرة.",
                f"{r.get('name')} is highlighted on screen. Say the price ({price} dinars) and one benefit in a short sentence.",
            )]
            if r.get("was"):
                parts.append(H(f"عليه خصم، كان سعره {_price(r['was'])}.", f"It's discounted from {_price(r['was'])}."))
            if r.get("out_of_stock"):
                parts.append(H("المنتج نفد حالياً، قوليلها هيك واقترحي بديل من نفس القسم.",
                               "It's sold out right now; tell her and suggest an alternative from the same group."))
            hint = " ".join(parts)
        elif r.get("found") is False:
            closest = ", ".join(r.get("closest") or [])
            if closest:
                hint = H(f"ما لقينا منتج بهالاسم. الأقرب: {closest}. اسأليها إذا قصدها واحد منهم.",
                         f"No product by that name. Closest: {closest}. Ask if she means one of them.")
            else:
                hint = H("ما لقينا منتج بهالاسم. اسأليها عن اسم المنتج.", "No product by that name. Ask her for the product name.")
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def open_aminotherapy_section(params: FunctionCallParams):
        section = params.arguments.get("section")
        r = await screen.run("open_aminotherapy_section", {"section": section})
        if r.get("shown"):
            follow = {
                "prices": H("قولي إنه السعر بيبدأ من 100 دينار وبيختلف حسب الشعر، واعرضي عليها تحجز.",
                            "Say it starts from 100 dinars and depends on the hair, and offer to book."),
                "booking": H("اعرضي عليها تبدأ طلب الحجز هلأ.", "Offer to start the booking request now."),
                "branches": H("اذكري الفرع الأقرب إلها بس، والباقي ظاهر على الشاشة.",
                              "Mention only the branch nearest to her; the rest are on screen."),
            }.get(section, H("جاوبي سؤالها بجملة أو جملتين، واعرضي عليها تحجز جلسة.",
                             "Answer her question in one or two sentences and offer to book a session."))
            hint = f"{moved(r)}. {follow}"
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def show_order_info(params: FunctionCallParams):
        r = await screen.run("show_order_info", {"topic": params.arguments.get("topic")})
        if r.get("shown"):
            hint = f"{moved(r)}. " + H("احكي بس النقطة اللي سألت عنها بجملة قصيرة.", "Answer only the point she asked about, briefly.")
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def show_branches(params: FunctionCallParams):
        r = await screen.run("show_branches", {"area": params.arguments.get("area", "")})
        if not r.get("shown"):
            hint = not_shown()
        elif r.get("matched"):
            hint = H(f"{r['matched']} مميّز على الشاشة. اذكري أقرب مكان بجملة، والأرقام ظاهرة قدّامها.",
                     f"{r['matched']} is highlighted on screen. Name the closest place in one sentence; the numbers are on screen.")
        elif r.get("found") is False:
            hint = H("ما لقينا هالمنطقة بالقائمة، فظهرت كل المراكز. اذكري مركز خلدا ومركز إربد، وقولي إنه الصيدليات ظاهرة تحت.",
                     "That area isn't in the list, so all centres are showing. Mention the Khalda and Irbid centres and say the pharmacies are listed below.")
        else:
            hint = f"{moved(r)}. " + H("اذكري مركز خلدا ومركز إربد بس، واسأليها وين ساكنة لتلاقي الأقرب.",
                                       "Mention only the Khalda and Irbid centres, and ask where she lives to find the nearest.")
        await params.result_callback({**r, "hint": hint})

    async def show_about_raghad(params: FunctionCallParams):
        r = await screen.run("show_about_raghad", {"section": params.arguments.get("section", "story")})
        if r.get("shown"):
            hint = f"{moved(r)}. " + H("احكي جملتين بس بفخر، والتفاصيل على الشاشة.", "Say two proud sentences; the details are on screen.")
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def set_screen_language(params: FunctionCallParams):
        r = await screen.run("set_screen_language", {"language": params.arguments.get("language", "ar")})
        if r.get("shown"):
            hint = H("الموقع صار بالعربي. كمّلي بالعربي باللهجة الأردنية.", "The website is now in English. Continue in English.")
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def go_to_home(params: FunctionCallParams):
        # Models sometimes "return home" right after showing something. Leaving the
        # screen the caller is looking at would undo that, so ignore it shortly after.
        if asyncio.get_running_loop().time() - screen.last_tool_at < 12:
            await params.result_callback({
                "shown": False, "skipped": True,
                "hint": H("خليناها على الشاشة الحالية. كمّلي الحكي بدون ما ترجعي للرئيسية.",
                          "We kept her on the current screen. Carry on without going back to the start."),
            })
            return
        r = await screen.run("go_to_home", {})
        hint = H("رجعنا للصفحة الرئيسية. اسأليها بشو كمان فيكِ تساعديها.", "Back on the home page. Ask what else you can help with.") if r.get("shown") else not_shown()
        await params.result_callback({**r, "hint": hint})

    async def start_booking_request(params: FunctionCallParams):
        r = await screen.run("start_booking_request", {})
        if r.get("shown"):
            missing = r.get("missing_required") or []
            hint = H("نموذج الحجز ظاهر على الشاشة. ", "The booking form is on screen. ")
            if missing:
                hint += H(f"اسأليها عن {missing[0]} أول، سؤال واحد كل مرة.", f"Ask for her {missing[0].lower()} first, one question at a time.")
            else:
                hint += H("كل الخانات المطلوبة معبّاية، اقريها عليها وتأكدي قبل الإرسال.", "All required fields are filled; read them back and confirm before sending.")
            hint += H(" بعد كل جواب نادي fill_booking_field.", " After each answer call fill_booking_field.")
        else:
            hint = not_shown() + H(" خدي الاسم والرقم والمدينة والوقت بالحكي، وقولي إنه الفريق رح يتصل.",
                                   " Take her name, number, city and time by voice and say the team will call.")
        await params.result_callback({**r, "hint": hint})

    async def fill_booking_field(params: FunctionCallParams):
        args = {"field": params.arguments.get("field"), "value": params.arguments.get("value", "")}
        r = await screen.run("fill_booking_field", args)
        if r.get("filled"):
            missing = r.get("missing_required") or []
            if missing:
                hint = H(f"الخانة تعبّت قدّامها. اسأليها عن {missing[0]} هلأ.", f"The field is filled in front of her. Now ask for her {missing[0].lower()}.")
            else:
                hint = H(
                    "كل الخانات المطلوبة تعبّت. اقريلها الاسم والرقم والمدينة والوقت بجملة وحدة واسأليها إذا صح. لما تقول صح، نادي submit_booking_request.",
                    "All required fields are filled. Read back the name, number, city and time in one sentence and ask if it's right. When she confirms, call submit_booking_request.",
                )
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    async def submit_booking_request(params: FunctionCallParams):
        r = await screen.run("submit_booking_request", {})
        if r.get("ready"):
            saved = await post_booking(r.get("fields") or {})
            await screen.run("booking_status", {"status": "sent" if saved else "error"})
            r["sent"] = saved
            if saved:
                hint = H("الطلب وصل للفريق وظهر تأكيد على الشاشة. قوليلها إنه الفريق رح يتصل فيها ليأكّد الموعد، واشكريها.",
                         "The request reached the team and a confirmation is on screen. Tell her the team will call to confirm, and thank her.")
            else:
                hint = H("ما قدرنا نرسل الطلب. اعتذري وقوليلها تتصل على 06 222 2700.",
                         "We couldn't send the request. Apologise and ask her to call 06 222 2700.")
        elif r.get("missing_required"):
            hint = H(f"لسا ناقص: {'، '.join(r['missing_required'])}. اسأليها عنهم قبل الإرسال.",
                     f"Still missing: {', '.join(r['missing_required'])}. Ask for them before sending.")
        else:
            hint = not_shown()
        await params.result_callback({**r, "hint": hint})

    return [
        FunctionSchema(
            name="show_product_category",
            description=(
                "Show the caller a whole group of products. Call it when she asks what you have for a type of "
                "product or a concern (hair, dry or damaged hair, dandruff, hair loss, skin, acne, whitening, body, "
                "kids, bath sets, Raghad Delicious, coloured lenses, gifts), or asks for a recommendation."
            ),
            properties={
                "category": {
                    "type": "string",
                    "enum": ["hair", "aminotherapy_care", "kids", "skin", "body", "bath_packages", "delicious", "lenses", "gifts"],
                    "description": "The product group that fits what she asked about.",
                }
            },
            required=["category"],
            handler=show_product_category,
        ),
        FunctionSchema(
            name="show_product",
            description=(
                "Point out one specific product on screen. Call it whenever you name, recommend or give the price "
                "of a particular product, or she asks about one by name."
            ),
            properties={
                "product": {"type": "string", "description": "The product name in Arabic, as in the knowledge base."}
            },
            required=["product"],
            handler=show_product,
        ),
        FunctionSchema(
            name="open_aminotherapy_section",
            description=(
                "Show part of the aminotherapy hair-straightening service. Call it when she asks what the session is, "
                "how it works or how long it takes, how much it costs, where the centres are, or how to book."
            ),
            properties={
                "section": {
                    "type": "string",
                    "enum": ["about", "steps", "prices", "branches", "booking"],
                    "description": "about = what it is and who it suits; steps = how the session goes and how long; "
                    "prices = cost; branches = where to do it; booking = how to book.",
                }
            },
            required=["section"],
            handler=open_aminotherapy_section,
        ),
        FunctionSchema(
            name="show_order_info",
            description=(
                "Show ordering information. Call it when she asks how long delivery takes or about shipping, "
                "how she can pay, or about exchanging or returning a product."
            ),
            properties={
                "topic": {"type": "string", "enum": ["delivery", "payment", "returns"], "description": "What she asked about."}
            },
            required=["topic"],
            handler=show_order_info,
        ),
        FunctionSchema(
            name="show_branches",
            description=(
                "Show where she can buy the products or visit a centre. Call it when she asks where you are, "
                "for the nearest branch or pharmacy, or names her area or city."
            ),
            properties={
                "area": {"type": "string", "description": "Her area or city if she said one (in Arabic), otherwise empty."}
            },
            required=[],
            handler=show_branches,
        ),
        FunctionSchema(
            name="show_about_raghad",
            description=(
                "Show the company story or the founder. Call it when she asks who Raghad Organics are, about the "
                "company, its awards or ingredients philosophy, or about Dr. Raghad Al-Mharib."
            ),
            properties={
                "section": {"type": "string", "enum": ["story", "founder"], "description": "story = the company; founder = Dr. Raghad."}
            },
            required=["section"],
            handler=show_about_raghad,
        ),
        FunctionSchema(
            name="set_screen_language",
            description=(
                "Switch the website to the caller's language. Call it as soon as she starts speaking English "
                "(language en), or switches back to Arabic (language ar). Do not call it if the screen language "
                "already matches."
            ),
            properties={
                "language": {"type": "string", "enum": ["ar", "en"], "description": "The language she is speaking now."}
            },
            required=["language"],
            handler=set_screen_language,
        ),
        FunctionSchema(
            name="go_to_home",
            description=(
                "Take her back to the start. Call it ONLY when she explicitly asks to go back to the beginning or the "
                "main screen. Never call it on your own, and never right after another show or open tool."
            ),
            properties={},
            required=[],
            handler=go_to_home,
        ),
        FunctionSchema(
            name="start_booking_request",
            description=(
                "Open the aminotherapy booking request form on screen. Call it as soon as she says she wants to book "
                "or reserve an aminotherapy session."
            ),
            properties={},
            required=[],
            handler=start_booking_request,
        ),
        FunctionSchema(
            name="fill_booking_field",
            description=(
                "Write one answer into the booking request form while she watches. Call it right after she tells you "
                "her name, phone number, city, hair type, hair length or preferred time."
            ),
            properties={
                "field": {
                    "type": "string",
                    "enum": ["name", "phone", "city", "hair_type", "hair_length", "preferred_time"],
                    "description": "Which answer she just gave.",
                },
                "value": {"type": "string", "description": "Her answer, cleaned up (phone as digits only)."},
            },
            required=["field", "value"],
            handler=fill_booking_field,
        ),
        FunctionSchema(
            name="submit_booking_request",
            description=(
                "Send the booking request to the team. Call it only after you read the details back to her and she "
                "confirmed they are right."
            ),
            properties={},
            required=[],
            handler=submit_booking_request,
        ),
    ]


async def run_bot(transport: BaseTransport, runner_args: RunnerArguments):
    logger.info(f"Starting demo bot ({AI_PROVIDER})")
    session_id = str(getattr(runner_args, "session_id", "") or "")

    async def log_unanswered_question(
        params: FunctionCallParams, question: str, topic: str = "other", customer_words: str = ""
    ):
        """Record a customer question that the knowledge base cannot answer, so the team can add the answer later.

        Args:
            question: The customer's question rewritten as one clear, complete sentence in Arabic.
            topic: One of: products, prices, delivery, payment, returns, branches, aminotherapy, company, other.
            customer_words: What the customer actually said, as close to their words as possible.
        """
        payload = {
            "question": question,
            "topic": topic,
            "customer_words": customer_words,
            "session_id": session_id,
            "source": "voice-bot",
        }
        saved = False
        if N8N_WEBHOOK_URL:
            try:
                async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=8)) as http:
                    async with http.post(N8N_WEBHOOK_URL, json=payload) as resp:
                        saved = resp.status == 200
                        if not saved:
                            logger.warning(f"n8n logging failed: HTTP {resp.status} {await resp.text()}")
            except Exception as e:
                logger.warning(f"n8n logging failed: {e}")
        logger.info(f"Unanswered question logged={saved}: {question}")
        await params.result_callback({"recorded": saved})

    async def post_booking(fields: dict) -> bool:
        payload = {**fields, "session_id": session_id, "source": "voice-bot"}
        if not N8N_BOOKING_WEBHOOK_URL:
            return False
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=8)) as http:
                async with http.post(N8N_BOOKING_WEBHOOK_URL, json=payload) as resp:
                    if resp.status == 200:
                        logger.info(f"Booking request sent for {fields.get('name')}")
                        return True
                    logger.warning(f"Booking request failed: HTTP {resp.status} {await resp.text()}")
        except Exception as e:
            logger.warning(f"Booking request failed: {e}")
        return False

    screen = ScreenBridge()
    tools = [log_unanswered_question, *build_screen_tools(screen, post_booking)]

    if AI_PROVIDER == "gemini":
        from pipecat.services.google.gemini_live.llm import GeminiLiveLLMService
        from pipecat.transcriptions.language import Language

        # Gemini Live hears, thinks and speaks in one model, with its own
        # server-side turn detection, so no separate STT/TTS/VAD is needed.
        gemini_settings = {
            "system_instruction": SYSTEM_PROMPT,
            "voice": os.getenv("GEMINI_VOICE", "Aoede"),
            # Gemini Live uses one language for speech; Arabic by default (GEMINI_LANGUAGE=en to change).
            "language": Language(os.getenv("GEMINI_LANGUAGE", "ar")),
        }
        if os.getenv("GEMINI_MODEL"):
            gemini_settings["model"] = os.environ["GEMINI_MODEL"]
        llm = GeminiLiveLLMService(
            api_key=GOOGLE_API_KEY,
            settings=GeminiLiveLLMService.Settings(**gemini_settings),
            tools=tools,
        )

        context = LLMContext()
        user_aggregator, assistant_aggregator = LLMContextAggregatorPair(context)
        pipeline = Pipeline(
            [
                transport.input(),  # your microphone audio
                user_aggregator,  # collect what you said
                llm,  # Gemini Live: listens, thinks and speaks
                transport.output(),  # bot audio back to the browser
                assistant_aggregator,  # remember what the bot said
            ]
        )
        pipeline_params = PipelineParams(enable_metrics=True, enable_usage_metrics=True)
    else:
        from pipecat.audio.vad.silero import SileroVADAnalyzer
        from pipecat.services.openai.llm import OpenAILLMService
        from pipecat.services.openai.stt import OpenAIRealtimeSTTService
        from pipecat.services.openai.tts import OpenAITTSService
        from pipecat.transcriptions.language import Language

        # 1. Speech-to-text: understands what you say
        # No fixed language: the service detects Arabic or English on its own.
        # (Its default is English, which garbles Arabic speech.) Force one with STT_LANGUAGE=ar|en.
        stt_lang = (os.getenv("STT_LANGUAGE") or "").strip().lower()
        stt = OpenAIRealtimeSTTService(
            api_key=OPENAI_API_KEY,
            settings=OpenAIRealtimeSTTService.Settings(language=Language(stt_lang) if stt_lang else None),
        )
        # 2. LLM: thinks up the reply (smaller model = faster replies; override with LLM_MODEL)
        llm = OpenAILLMService(
            api_key=OPENAI_API_KEY,
            settings=OpenAILLMService.Settings(
                model=os.getenv("LLM_MODEL", "gpt-4.1-mini"),
                system_instruction=SYSTEM_PROMPT,
            ),
        )
        # 3. Text-to-speech: speaks the reply
        tts = OpenAITTSService(
            api_key=OPENAI_API_KEY,
            settings=OpenAITTSService.Settings(voice="ballad"),
        )

        context = LLMContext(tools=tools)
        user_aggregator, assistant_aggregator = LLMContextAggregatorPair(
            context,
            user_params=LLMUserAggregatorParams(vad_analyzer=SileroVADAnalyzer()),
        )
        pipeline = Pipeline(
            [
                transport.input(),  # your microphone audio
                stt,  # speech -> text
                user_aggregator,  # collect what you said
                llm,  # text -> reply
                tts,  # reply -> speech
                transport.output(),  # bot audio back to the browser
                assistant_aggregator,  # remember what the bot said
            ]
        )
        pipeline_params = PipelineParams(
            audio_out_sample_rate=24000,
            enable_metrics=True,
            enable_usage_metrics=True,
        )

    worker = PipelineWorker(
        pipeline,
        params=pipeline_params,
        idle_timeout_secs=runner_args.pipeline_idle_timeout_secs,
        processor_unusable_policy=ProcessorUnusablePolicy.END,
    )

    # The browser answers screen commands with a "ui-result" client message.
    screen.worker = worker

    @worker.rtvi.event_handler("on_client_message")
    async def on_client_message(rtvi, message):
        if message.type == "ui-result":
            screen.resolve(message.data)
        elif message.type == "ui-lang":
            lang = (message.data or {}).get("lang")
            if lang not in ("ar", "en"):
                return
            if not greeted.is_set():
                # First message from the page: greet in the language it shows.
                screen.lang = lang
                await greet()
            elif lang != screen.lang:
                # The caller pressed the language toggle during the call.
                screen.lang = lang
                context.add_message({
                    "role": "developer",
                    "content": "The caller switched the website to "
                    + ("English. From now on answer in English." if lang == "en" else "Arabic. From now on answer in Jordanian Arabic."),
                })

    runner = WorkerRunner(handle_sigint=runner_args.handle_sigint)
    await runner.add_workers(worker)

    greeted = asyncio.Event()

    async def greet():
        if greeted.is_set():
            return
        greeted.set()
        context.add_message(
            {
                "role": "developer",
                "content": (
                    "Greet the caller in English as Raghad Organics customer service and ask how you can help, in one short sentence."
                    if screen.lang == "en"
                    else "Greet the caller in Jordanian Arabic as Raghad Organics customer service and ask how you can help, in one short sentence."
                ),
            }
        )
        await worker.queue_frames([LLMRunFrame()])

    @transport.event_handler("on_client_connected")
    async def on_client_connected(transport, client):
        logger.info("Browser connected")

        # The page sends its language ("ui-lang") as soon as the bot is ready;
        # if it never does (e.g. the stock /client/ page), greet in Arabic.
        async def greet_fallback():
            await asyncio.sleep(3)
            await greet()

        asyncio.create_task(greet_fallback())

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):
        logger.info("Browser disconnected")
        await runner.cancel()

    await runner.run()


async def bot(runner_args: RunnerArguments):
    """Main bot entry point used by the Pipecat runner."""
    transport = await create_transport(runner_args, transport_params)
    await run_bot(transport, runner_args)


def mount_raghad_ui():
    """Serve the branded Raghad Organics page at /raghad/ and make it the home page.

    The stock Pipecat page stays available at /client/ as a fallback, and the
    WebRTC endpoint (/api/offer) is untouched, so both pages talk to the same bot.
    """
    from fastapi import HTTPException
    from fastapi.responses import FileResponse, RedirectResponse

    from pipecat.runner.run import app

    ui_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "raghad_ui")
    if not os.path.isdir(ui_dir):
        logger.warning(f"Branded UI folder not found ({ui_dir}); using the default /client/ page.")
        return
    ui_root = os.path.realpath(ui_dir)
    index_file = os.path.join(ui_root, "index.html")
    no_cache = {"Cache-Control": "no-cache"}

    # Registered before the runner's own "/" route, so this one wins.
    @app.get("/", include_in_schema=False)
    async def home():
        return RedirectResponse(url="/raghad/")

    @app.get("/raghad", include_in_schema=False)
    async def raghad_no_slash():
        return RedirectResponse(url="/raghad/")

    # The page is a single-page app with client-side routes (/raghad/products,
    # /raghad/aminotherapy, ...). Real files are served as they are; any other
    # path under /raghad/ gets index.html, and the router shows the right page.
    @app.get("/raghad/{path:path}", include_in_schema=False)
    async def raghad_ui(path: str):
        if path:
            target = os.path.realpath(os.path.join(ui_root, path))
            if target.startswith(ui_root + os.sep) and os.path.isfile(target):
                return FileResponse(target, headers=no_cache)
            if os.path.splitext(path)[1]:  # a missing file, not a page
                raise HTTPException(status_code=404)
        return FileResponse(index_file, headers=no_cache)

    logger.info("Raghad Organics UI mounted at /raghad/  (original UI: /client/)")


def add_deploy_routes():
    """Routes and protection needed when the bot runs on a public server (Railway).

    - /healthz: lets Railway check the service is up.
    - /raghad-config: hands the TURN/STUN servers (PIPECAT_ICE_SERVERS) to the
      browser page, so both sides of the call use the same relay.
    - SITE_PASSWORD (optional, off by default): if set, the whole site asks for a
      username/password (username "raghad", or SITE_USER). Leave it unset to let
      anyone with the link try the demo.
    """
    import base64
    import secrets

    from fastapi import Request
    from fastapi.responses import JSONResponse, Response

    from pipecat.runner.run import app

    @app.get("/healthz", include_in_schema=False)
    async def healthz():
        return {"status": "ok"}

    @app.get("/raghad-config", include_in_schema=False)
    async def raghad_config():
        raw = os.getenv("PIPECAT_ICE_SERVERS")
        ice_servers = []
        if raw:
            try:
                from pipecat.runner.run import _parse_ice_servers

                ice_servers = _parse_ice_servers(raw)
            except Exception as e:
                logger.error(f"Could not read PIPECAT_ICE_SERVERS: {e}")
        return JSONResponse({"iceServers": ice_servers}, headers={"Cache-Control": "no-store"})

    password = os.getenv("SITE_PASSWORD", "").strip()
    if not password:
        logger.info("Public mode: no SITE_PASSWORD set, anyone with the link can use this bot.")
        return

    username = os.getenv("SITE_USER", "raghad").strip() or "raghad"
    expected = "Basic " + base64.b64encode(f"{username}:{password}".encode()).decode()
    open_paths = {"/healthz"}

    @app.middleware("http")
    async def require_password(request: Request, call_next):
        if request.url.path in open_paths:
            return await call_next(request)
        given = request.headers.get("authorization", "")
        if secrets.compare_digest(given.encode(), expected.encode()):
            return await call_next(request)
        return Response(
            status_code=401,
            headers={"WWW-Authenticate": 'Basic realm="Raghad Organics demo", charset="UTF-8"'},
        )

    logger.info(f"Password protection is on (username: {username}).")


def load_cloudflare_turn():
    """Use Cloudflare TURN when CLOUDFLARE_TURN_KEY_ID / CLOUDFLARE_TURN_API_TOKEN are set.

    Fetches short-lived TURN credentials once at startup and puts them in
    PIPECAT_ICE_SERVERS, which both the bot (server side) and the web page
    (via /raghad-config) read. Must run before the runner parses its arguments.
    Without these variables, PIPECAT_ICE_SERVERS is used as it is.
    """
    import json
    import urllib.error
    import urllib.request

    key_id = os.getenv("CLOUDFLARE_TURN_KEY_ID", "").strip()
    token = os.getenv("CLOUDFLARE_TURN_API_TOKEN", "").strip()
    if not key_id or not token:
        return

    url = f"https://rtc.live.cloudflare.com/v1/turn/keys/{key_id}/credentials/generate-ice-servers"
    data = None
    for ttl in (172800, 86400):  # 48h, falling back to 24h
        req = urllib.request.Request(
            url,
            data=json.dumps({"ttl": ttl}).encode(),
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                # Cloudflare can reject the default "Python-urllib" user agent.
                "User-Agent": "raghad-voice-assistant/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode())
            break
        except urllib.error.HTTPError as e:
            body = e.read().decode(errors="replace")[:300]
            logger.warning(f"Cloudflare TURN request (ttl={ttl}) failed: HTTP {e.code} {body}")
        except Exception as e:
            logger.warning(f"Cloudflare TURN request (ttl={ttl}) failed: {e}")
    if not data:
        logger.error("Could not get Cloudflare TURN credentials; keeping PIPECAT_ICE_SERVERS as it is.")
        return

    servers = data.get("iceServers") or []
    if isinstance(servers, dict):
        servers = [servers]
    flat = []
    for entry in servers:
        urls = entry.get("urls") or []
        if isinstance(urls, str):
            urls = [urls]
        for u in urls:
            if u.split("?")[0].rsplit(":", 1)[-1] == "53":  # port 53 is blocked by browsers
                continue
            item = {"urls": u}
            if entry.get("username"):
                item["username"] = entry["username"]
                item["credential"] = entry.get("credential", "")
            flat.append(item)

    # The server side only uses the first TURN address, so put TCP first
    # (cloud hosts like Render/Railway have no UDP), then TLS, then the rest.
    def rank(item):
        u = item["urls"]
        if u.startswith("turn:") and "transport=tcp" in u:
            return 0
        if u.startswith("turns:"):
            return 1
        if u.startswith("turn:"):
            return 2
        return 3

    flat.sort(key=rank)
    if not any(i["urls"].startswith(("turn:", "turns:")) for i in flat):
        logger.error("Cloudflare returned no TURN addresses; keeping PIPECAT_ICE_SERVERS as it is.")
        return
    os.environ["PIPECAT_ICE_SERVERS"] = json.dumps(flat)
    logger.info(f"Using Cloudflare TURN ({len(flat)} addresses, first: {flat[0]['urls']})")


if __name__ == "__main__":
    from pipecat.runner.run import main

    load_cloudflare_turn()
    add_deploy_routes()
    mount_raghad_ui()
    main()
