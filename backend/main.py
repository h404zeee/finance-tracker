from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List
import os

from database import init_db, get_db, Transaction
from schemas import TransactionCreate, TransactionResponse, BalanceResponse, CategoryStats

app = FastAPI(title="Finance Tracker API")

# Разрешаем CORS для фронтенда
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # В продакшене замени на конкретный домен
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Инициализируем базу данных при запуске
@app.on_event("startup")
def startup():
    init_db()

@app.post("/transactions/", response_model=TransactionResponse)
def create_transaction(transaction: TransactionCreate, db: Session = Depends(get_db)):
    db_transaction = Transaction(
        user_id=transaction.user_id,
        amount=transaction.amount,
        transaction_type=transaction.transaction_type,
        category=transaction.category,
        description=transaction.description,
        date=transaction.date,
        created_at=datetime.now()
    )
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

@app.get("/transactions/{user_id}", response_model=List[TransactionResponse])
def get_transactions(user_id: int, db: Session = Depends(get_db)):
    transactions = db.query(Transaction).filter(Transaction.user_id == user_id).order_by(Transaction.date.desc()).all()
    return transactions

@app.get("/balance/{user_id}", response_model=BalanceResponse)
def get_balance(user_id: int, db: Session = Depends(get_db)):
    income = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.transaction_type == "income"
    ).all()
    
    expense = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.transaction_type == "expense"
    ).all()
    
    total_income = sum(t.amount for t in income)
    total_expense = sum(t.amount for t in expense)
    
    return BalanceResponse(
        total_income=total_income,
        total_expense=total_expense,
        balance=total_income - total_expense
    )

@app.get("/stats/{user_id}")
def get_category_stats(user_id: int, db: Session = Depends(get_db)):
    expenses = db.query(Transaction).filter(
        Transaction.user_id == user_id,
        Transaction.transaction_type == "expense"
    ).all()
    
    if not expenses:
        return []
    
    total_expense = sum(t.amount for t in expenses)
    
    categories = {}
    for t in expenses:
        if t.category not in categories:
            categories[t.category] = 0
        categories[t.category] += t.amount
    
    stats = []
    for category, total in categories.items():
        percentage = (total / total_expense * 100) if total_expense > 0 else 0
        stats.append(CategoryStats(
            category=category,
            total=total,
            percentage=round(percentage, 2)
        ))
    
    # Сортируем по убыванию суммы
    stats.sort(key=lambda x: x.total, reverse=True)
    
    return stats

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)