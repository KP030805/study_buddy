import os
import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer

# Disable posthog telemetry
os.environ['ANONYMIZED_TELEMETRY'] = 'False'
try:
    import posthog
    posthog.capture = lambda *args, **kwargs: None
except Exception:
    pass

# Initialize ChromaDB persistent client in clean storage dir
CHROMA_DB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'chroma_storage')
if not os.path.exists(CHROMA_DB_DIR):
    os.makedirs(CHROMA_DB_DIR, exist_ok=True)

chroma_settings = Settings(
    anonymized_telemetry=False,
    is_persistent=True,
    persist_directory=CHROMA_DB_DIR
)
chroma_client = chromadb.PersistentClient(path=CHROMA_DB_DIR, settings=chroma_settings)

# Initialize Sentence Transformer model
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')

def get_or_create_collection(document_id):
    """
    Creates a unique collection for each document based on its ID.
    Using 'doc_{id}' as the collection name.
    """
    collection_name = f"doc_{document_id}"
    return chroma_client.get_or_create_collection(name=collection_name)

def chunk_text(text, chunk_size=500, overlap=50):
    """
    Splits text into chunks of roughly `chunk_size` characters, with `overlap`.
    """
    chunks = []
    start = 0
    if not text:
        return chunks
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start += chunk_size - overlap
    return chunks

def index_document(document_id, text):
    """
    Chunks the document text, generates embeddings, and stores them in ChromaDB.
    """
    try:
        if not text or not text.strip():
            return False
            
        collection = get_or_create_collection(document_id)
        
        # Check if already indexed
        if collection.count() > 0:
            return True
            
        chunks = chunk_text(text)
        if not chunks:
            return False
            
        # Generate embeddings
        embeddings = embedding_model.encode(chunks).tolist()
        
        # Prepare data for Chroma
        ids = [f"chunk_{i}" for i in range(len(chunks))]
        metadatas = [{"document_id": document_id, "chunk_index": i} for i in range(len(chunks))]
        
        # Add to collection
        collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadatas
        )
        
        return True
    except Exception as e:
        print(f"[RAG WARNING] Failed to index document {document_id}: {e}")
        return False

def query_document(document_id, query_text, n_results=4):
    """
    Queries the document's collection for relevant chunks.
    """
    try:
        collection = get_or_create_collection(document_id)
        
        if collection.count() == 0:
            return ""
            
        # Generate query embedding
        query_embedding = embedding_model.encode([query_text]).tolist()
        
        # Query collection
        results = collection.query(
            query_embeddings=query_embedding,
            n_results=min(n_results, collection.count())
        )
        
        if not results['documents'] or not results['documents'][0]:
            return ""
            
        # Combine retrieved chunks into a single context string
        context = "\n\n---\n\n".join(results['documents'][0])
        return context
    except Exception as e:
        print(f"[RAG WARNING] Query failed for doc {document_id}: {e}")
        return ""
