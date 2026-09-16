import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

# Load the connection string from the .env file
load_dotenv()
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL")

# Create the SQLAlchemy engine to talk to Supabase
# We add pool_pre_ping=True to prevent random connection drops
engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True)

# Create a session maker to handle database transactions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# This is the base class all our future database tables will inherit from
Base = declarative_base()

# Dependency function we will use in our FastAPI routes to get a database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()