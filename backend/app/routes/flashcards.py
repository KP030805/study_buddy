from flask import Blueprint, request, jsonify, session
from app.models.document import Document
from app.models.flashcard import FlashcardSet
from app import db
from app.utils.auth_middleware import login_required
from app.services.document_processor import extract_text_from_file
from app.services.ai_service import generate_flashcards

flashcards_bp = Blueprint('flashcards', __name__)

@flashcards_bp.route('/generate', methods=['POST'])
@login_required
def create_flashcards():
    data = request.get_json()
    document_id = data.get('document_id')
    
    if not document_id:
        return jsonify({'error': 'Document ID is required'}), 400
        
    user_id = session['user_id']
    
    doc = Document.query.filter_by(id=document_id, user_id=user_id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    try:
        text = extract_text_from_file(doc.file_path)
        if not text.strip():
            return jsonify({'error': 'Could not extract text from document'}), 400
            
        cards = generate_flashcards(text)
        
        for i, card in enumerate(cards):
            card['id'] = i + 1
            
        fc_set = FlashcardSet(
            user_id=user_id,
            document_id=document_id,
            title=f"{doc.original_filename} - Flashcards",
            cards=cards
        )
        
        db.session.add(fc_set)
        db.session.commit()
        
        return jsonify({'message': 'Flashcards generated successfully', 'flashcard_set': fc_set.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to generate flashcards', 'details': str(e)}), 500

@flashcards_bp.route('', methods=['GET'])
@login_required
def list_flashcards():
    user_id = session['user_id']
    sets = FlashcardSet.query.filter_by(user_id=user_id).order_by(FlashcardSet.created_at.desc()).all()
    
    return jsonify({
        'flashcard_sets': [s.to_dict() for s in sets]
    }), 200

@flashcards_bp.route('/<int:set_id>', methods=['GET'])
@login_required
def get_flashcard_set(set_id):
    user_id = session['user_id']
    fc_set = FlashcardSet.query.filter_by(id=set_id, user_id=user_id).first()
    
    if not fc_set:
        return jsonify({'error': 'Flashcard set not found'}), 404
        
    return jsonify({'flashcard_set': fc_set.to_dict()}), 200

@flashcards_bp.route('/<int:set_id>', methods=['DELETE'])
@login_required
def delete_flashcard_set(set_id):
    user_id = session['user_id']
    fc_set = FlashcardSet.query.filter_by(id=set_id, user_id=user_id).first()
    
    if not fc_set:
        return jsonify({'error': 'Flashcard set not found'}), 404
        
    try:
        db.session.delete(fc_set)
        db.session.commit()
        return jsonify({'message': 'Flashcard set deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete flashcard set', 'details': str(e)}), 500
