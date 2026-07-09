import os
from datetime import datetime
from flask import Flask, render_template, request, jsonify
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
# Configure SQLite database
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Database Model
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(100), nullable=False)
    is_available = db.Column(db.Boolean, default=False, nullable=False)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'role': self.role,
            'is_available': self.is_available,
            'last_updated': self.last_updated.strftime('%I:%M %p') if self.last_updated else ''
        }

# Routes
@app.route('/')
def index():
    users = User.query.all()
    return render_template('index.html', users=users)

@app.route('/api/toggle/<int:user_id>', methods=['POST'])
def toggle_availability(user_id):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Toggle the boolean value
    user.is_available = not user.is_available
    # SQLAlchemy onupdate handles the last_updated automatically when we commit
    db.session.commit()
    
    return jsonify(user.to_dict())

@app.route('/api/users', methods=['POST'])
def add_user():
    data = request.json
    name = data.get('name')
    role = data.get('role')
    is_available = data.get('is_available', False)

    if not name or not role:
        return jsonify({'error': 'Name and role are required'}), 400
    
    new_user = User(name=name, role=role, is_available=is_available)
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify(new_user.to_dict()), 201

# Initialize Database and seed data
def init_db():
    with app.app_context():
        db.create_all()
        # Seed dummy data if table is empty
        if not User.query.first():
            dummy_users = [
                User(name="Alice Smith", role="Frontend Developer", is_available=True),
                User(name="Bob Jones", role="Backend Developer", is_available=False),
                User(name="Charlie Brown", role="Designer", is_available=True),
                User(name="Diana Prince", role="Project Manager", is_available=False),
            ]
            db.session.bulk_save_objects(dummy_users)
            db.session.commit()
            print("Database initialized and seeded with dummy data.")

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)
