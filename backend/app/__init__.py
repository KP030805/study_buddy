from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_session import Session
from flask_cors import CORS
from config import Config

db = SQLAlchemy()
migrate = Migrate()
sess = Session()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.url_map.strict_slashes = False

    db.init_app(app)
    migrate.init_app(app, db)
    sess.init_app(app)
    CORS(app, supports_credentials=True, origins=['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5000', 'http://127.0.0.1:5000'])

    from app.routes import auth_bp, documents_bp, summaries_bp, quizzes_bp, flashcards_bp, chat_bp
    from app.routes.planner import planner_bp
    from app.routes.user import user_bp
    from app.routes.history import history_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    app.register_blueprint(history_bp, url_prefix='/api/history')
    app.register_blueprint(documents_bp, url_prefix='/api/documents')
    app.register_blueprint(summaries_bp, url_prefix='/api/summaries')
    app.register_blueprint(quizzes_bp, url_prefix='/api/quizzes')
    app.register_blueprint(flashcards_bp, url_prefix='/api/flashcards')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    app.register_blueprint(planner_bp, url_prefix='/api/planner')
    @app.route('/health')
    def health_check():
        return {'status': 'ok'}

    from werkzeug.exceptions import HTTPException
    from flask import jsonify

    @app.errorhandler(HTTPException)
    def handle_http_exception(e):
        return jsonify({
            "error": e.name,
            "description": e.description
        }), e.code

    @app.errorhandler(Exception)
    def handle_exception(e):
        import traceback
        traceback.print_exc()
        return jsonify({
            "error": "Internal Server Error",
            "description": str(e)
        }), 500

    return app
