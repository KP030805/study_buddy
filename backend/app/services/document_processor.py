import os
import docx
import pdfplumber

def extract_text_from_file(file_path):
    if not os.path.exists(file_path):
        raise FileNotFoundError("File not found")
        
    ext = file_path.rsplit('.', 1)[1].lower()
    text = ""
    
    try:
        if ext == 'pdf':
            # Extract up to 30 pages using pdfplumber
            with pdfplumber.open(file_path) as pdf:
                pages_to_extract = min(len(pdf.pages), 30)
                for i in range(pages_to_extract):
                    page_text = pdf.pages[i].extract_text()
                    if page_text:
                        text += page_text + "\n"
        elif ext == 'docx':
            doc = docx.Document(file_path)
            for para in doc.paragraphs:
                text += para.text + "\n"
                
            # Limit text length roughly to avoid massive payload for this phase
            # Assuming ~3000 chars per page, 30 pages = 90,000 chars
            if len(text) > 90000:
                text = text[:90000]
        else:
            raise ValueError("Unsupported file type")
            
        return text
    except Exception as e:
        raise Exception(f"Failed to extract text: {str(e)}")
