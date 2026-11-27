import json
import os
from openai import OpenAI
from flask import current_app

# Groq gateway — Ultra-fast OpenAI-compatible endpoint with generous free tier.
GROQ_BASE_URL = os.environ.get("GROQ_BASE_URL", "https://api.groq.com/openai/v1")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b")
FALLBACK_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]


def _get_api_key():
    api_key = (
        (current_app.config.get('GROQ_API_KEY') if current_app else None)
        or os.environ.get('GROQ_API_KEY')
        or os.environ.get('ZEN_API_KEY')
    )
    if not api_key:
        raise ValueError("GROQ_API_KEY is not set. Please set it in your .env file.")
    return api_key


def _chat(prompt):
    client = OpenAI(api_key=_get_api_key(), base_url=GROQ_BASE_URL)
    last_err = None
    for model_name in [GROQ_MODEL] + [m for m in FALLBACK_MODELS if m != GROQ_MODEL]:
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[{"role": "user", "content": prompt}],
            )
            return response.choices[0].message.content
        except Exception as e:
            last_err = e
            continue
    raise last_err


def _parse_json(text):
    # Tolerate markdown code fences around the JSON payload.
    text = text.strip()
    if "```" in text:
        # Find json or generic fence
        parts = text.split("```")
        for part in parts:
            trimmed = part.strip()
            if trimmed.startswith("json"):
                trimmed = trimmed[4:].strip()
            if (trimmed.startswith("{") and trimmed.endswith("}")) or (trimmed.startswith("[") and trimmed.endswith("]")):
                text = trimmed
                break
    return json.loads(text)


def generate_study_summary(text):
    prompt = f"""
    Analyze the following text from a study document and provide a comprehensive structured summary.

    Return the output strictly in the following JSON format:
    {{
        "executive_summary": "A 2-3 paragraph high-level overview of the document's main topic and purpose.",
        "key_concepts": ["concept 1", "concept 2", "concept 3"],
        "important_points": ["point 1", "point 2", "point 3"],
        "revision_notes": ["note 1", "note 2", "note 3"]
    }}

    Text to analyze:
    {text}
    """

    try:
        response = _chat(prompt)
        return _parse_json(response)
    except Exception as e:
        raise Exception(f"Failed to generate summary with AI: {str(e)}")


def generate_quiz(text, difficulty):
    prompt = f"""
    Based on the following text, generate a quiz with 10 questions.
    The difficulty level should be: {difficulty}.
    Include a mix of question types: Multiple Choice (mcq), True/False (tf), and Short Answer (short).

    Return the output STRICTLY as a JSON array of objects, with each object matching this structure:
    {{
        "type": "mcq" | "tf" | "short",
        "question_text": "The question itself",
        "options": ["Option A", "Option B", "Option C", "Option D"], // ONLY include for 'mcq' type
        "correct_answer": "The exact correct answer (must match one of the options for mcq, 'True' or 'False' for tf, or a concise word/phrase for short)"
    }}

    Text to analyze:
    {text}
    """

    try:
        response = _chat(prompt)
        return _parse_json(response)
    except Exception as e:
        raise Exception(f"Failed to generate quiz with AI: {str(e)}")


def generate_flashcards(text):
    prompt = f"""
    Based on the following text, extract the most important definitions, concepts, and facts, and generate a set of 15 to 20 flashcards.

    Return the output STRICTLY as a JSON array of objects, with each object matching this structure:
    {{
        "front": "The concept, term, or question",
        "back": "The definition, explanation, or answer"
    }}

    Text to analyze:
    {text}
    """

    try:
        response = _chat(prompt)
        return _parse_json(response)
    except Exception as e:
        raise Exception(f"Failed to generate flashcards with AI: {str(e)}")


def generate_chat_response(query, context, history):
    history_text = ""
    if history:
        for msg in history[-5:]:
            role = "User" if msg.role == 'user' else "AI Tutor"
            history_text += f"{role}: {msg.content}\n"

    prompt = f"""
    You are an AI Study Tutor for the app 'StudyBuddy AI'.
    Your goal is to help the user understand their study materials.

    Answer the user's question based strictly on the provided context from their document.
    If the context does not contain the answer, say "I don't have enough information in your document to answer that accurately."
    Do not invent or hallucinate information.

    Previous Conversation History:
    {history_text}

    Document Context:
    {context}

    User's Question:
    {query}
    """

    try:
        return _chat(prompt)
    except Exception as e:
        raise Exception(f"Failed to generate chat response with AI: {str(e)}")


def generate_study_plan(subject, exam_date, daily_hours):
    prompt = f"""
    Generate a study plan for the subject: {subject}.
    The exam date is {exam_date} and the user can study for {daily_hours} hours per day.
    Return a structured JSON with 'daily_plan' array (each item having 'day_number', 'topic', 'duration_hours'),
    'weekly_plan' array (each item having 'week_number', 'focus_area'),
    and 'revision_schedule' array (each item having 'day_before_exam', 'task').
    Ensure the output is strictly valid JSON:
    {{
      "daily_plan": [
        {{"day_number": 1, "topic": "Topic A", "duration_hours": 2}}
      ],
      "weekly_plan": [
        {{"week_number": 1, "focus_area": "Topic A & B"}}
      ],
      "revision_schedule": [
        {{"day_before_exam": 3, "task": "Review past papers"}}
      ]
    }}
    """

    try:
        response = _chat(prompt)
        return _parse_json(response)
    except Exception as e:
        raise Exception(f"Failed to generate study plan with AI: {str(e)}")
