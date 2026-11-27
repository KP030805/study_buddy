from flask import Blueprint, request, jsonify, session
from app.models.document import Document
from app.models.summary import Summary
from app import db
from app.utils.auth_middleware import login_required
from app.services.document_processor import extract_text_from_file
from app.services.ai_service import generate_study_summary

summaries_bp = Blueprint('summaries', __name__)

@summaries_bp.route('/generate', methods=['POST'])
@login_required
def generate_summary():
    data = request.get_json()
    document_id = data.get('document_id')
    force_regenerate = data.get('force', False)
    
    if not document_id:
        return jsonify({'error': 'Document ID is required'}), 400
        
    user_id = session['user_id']
    
    # Ensure document exists and belongs to user
    doc = Document.query.filter_by(id=document_id, user_id=user_id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    # Check if summary already exists
    if not force_regenerate:
        existing_summary = Summary.query.filter_by(document_id=document_id, user_id=user_id).first()
        if existing_summary:
            return jsonify({'message': 'Summary retrieved', 'summary': existing_summary.to_dict()}), 200
            
    try:
        # 1. Extract text
        text = extract_text_from_file(doc.file_path)
        
        if not text.strip():
            return jsonify({'error': 'Could not extract text from document or document is empty'}), 400
            
        # 2. Call AI Service
        ai_result = generate_study_summary(text)
        
        # 3. Save to DB
        if force_regenerate:
            Summary.query.filter_by(document_id=document_id, user_id=user_id).delete()
            
        new_summary = Summary(
            user_id=user_id,
            document_id=document_id,
            executive_summary=ai_result.get('executive_summary', ''),
            key_concepts=ai_result.get('key_concepts', []),
            important_points=ai_result.get('important_points', []),
            revision_notes=ai_result.get('revision_notes', [])
        )
        
        db.session.add(new_summary)
        db.session.commit()
        
        return jsonify({'message': 'Summary generated successfully', 'summary': new_summary.to_dict()}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to process document', 'details': str(e)}), 500

@summaries_bp.route('/document/<int:document_id>', methods=['GET'])
@login_required
def get_summary(document_id):
    user_id = session['user_id']
    
    doc = Document.query.filter_by(id=document_id, user_id=user_id).first()
    if not doc:
        return jsonify({'error': 'Document not found'}), 404
        
    summary = Summary.query.filter_by(document_id=document_id, user_id=user_id).first()
    
    if not summary:
        return jsonify({'error': 'Summary not found for this document'}), 404
        
    return jsonify({'summary': summary.to_dict()}), 200

@summaries_bp.route('/<int:summary_id>', methods=['DELETE'])
@login_required
def delete_summary(summary_id):
    user_id = session['user_id']
    summary = Summary.query.filter_by(id=summary_id, user_id=user_id).first()
    
    if not summary:
        return jsonify({'error': 'Summary not found'}), 404
        
    try:
        db.session.delete(summary)
        db.session.commit()
        return jsonify({'message': 'Summary deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete summary', 'details': str(e)}), 500
