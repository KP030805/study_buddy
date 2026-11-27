import os
# NLTK's CWD import-security hook false-positives on the nested venv
# (site-packages lives inside the project dir); disable it before app imports.
os.environ.setdefault('NLTK_DISABLE_IMPORT_SECURITY', '1')

from app import create_app, db

app = create_app()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
