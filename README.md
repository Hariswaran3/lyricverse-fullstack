# LyricVerse - Full-Stack GenAI Music & Lyrics Platform

## Architecture
- **Frontend**: React (Vite) on Port `5173`
- **Backend**: Spring Boot (Java 17) on Port `8080`
- **Database**: MySQL on Port `3306` (`lyricverse_db`)
- **AI Microservice**: Python FastAPI + Google Gemini API on Port `8000`
  - Lyrics Translation
  - Lyrics Meaning & Line-by-Line Explanation
  - Mood & Sentiment Analysis

## Prerequisites
- Node.js 18+
- Java 17+ & Maven
- Python 3.10+
- MySQL Server 8.0+
- Google Gemini API Key

## Setup Instructions

### 1. Database (MySQL)
Create the database in MySQL:
```sql
CREATE DATABASE lyricverse_db;
```

### 2. FastAPI AI Service (Port 8000)
```bash
cd fastapi-service
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
export GEMINI_API_KEY="your_actual_gemini_api_key"
uvicorn main:app --reload --port 8000
```

### 3. Spring Boot Backend (Port 8080)
Update `spring-backend/src/main/resources/application.properties` with your MySQL password (`YOUR_PASSWORD`), then run:
```bash
cd spring-backend
mvn spring-boot:run
```

### 4. React Frontend (Port 5173)
```bash
cd react-frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
