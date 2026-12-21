from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class TransactionCreate(BaseModel):
    user_id: int
    amount: float
    transaction_type: str  # 'income' or 'expense'
    category: str
    description: Optional[str] = None
    date: datetime

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    amount: float
    transaction_type: str
    category: str
    description: Optional[str] = None
    date: datetime
    created_at: datetime
    
    class Config:
        from_attributes = True

class BalanceResponse(BaseModel):
    total_income: float
    total_expense: float
    balance: float

class CategoryStats(BaseModel):
    category: str
    total: float
    percentage: float