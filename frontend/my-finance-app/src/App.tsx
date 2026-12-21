import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import './App.css';

ChartJS.register(ArcElement, Tooltip, Legend);

const API_URL = 'http://localhost:8000';

interface Transaction {
  id: number;
  amount: number;
  transaction_type: string;
  category: string;
  description: string | null;
  date: string;
}

interface Balance {
  total_income: number;
  total_expense: number;
  balance: number;
}

interface CategoryStat {
  category: string;
  total: number;
  percentage: number;
}

function App() {
  const [userId] = useState<number>(123456789); // Заглушка, потом заменим на реальный Telegram ID
  const [balance, setBalance] = useState<Balance | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<CategoryStat[]>([]);
  const [showForm, setShowForm] = useState(false);
  
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('food');
  const [description, setDescription] = useState('');

  const categories = ['food', 'transport', 'housing', 'entertainment', 'health', 'education', 'other'];

const fetchData = React.useCallback(async () => {
  try {
    const balanceRes = await axios.get(`${API_URL}/balance/${userId}`);
    setBalance(balanceRes.data);
    
    const transactionsRes = await axios.get(`${API_URL}/transactions/${userId}`);
    setTransactions(transactionsRes.data.slice(0, 5));
    
    const statsRes = await axios.get(`${API_URL}/stats/${userId}`);
    setStats(statsRes.data);
  } catch (error) {
    console.error('Error fetching data:', error);
  }
}, [userId]);

useEffect(() => {
  if (userId > 0) {
    fetchData();
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [userId]);

  const fetchData = async () => {
    try {
      const balanceRes = await axios.get(`${API_URL}/balance/${userId}`);
      setBalance(balanceRes.data);
      
      const transactionsRes = await axios.get(`${API_URL}/transactions/${userId}`);
      setTransactions(transactionsRes.data.slice(0, 5)); // Последние 5
      
      const statsRes = await axios.get(`${API_URL}/stats/${userId}`);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const transaction = {
      user_id: userId,
      amount: parseFloat(amount),
      transaction_type: type,
      category: category,
      description: description || null,
      date: new Date().toISOString()
    };

    try {
      await axios.post(`${API_URL}/transactions/`, transaction);
      setAmount('');
      setDescription('');
      setShowForm(false);
      fetchData(); // Обновляем данные
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Ошибка при сохранении транзакции');
    }
  };

  if (!balance) {
    return <div className="loading">Загрузка...</div>;
  }

  const chartData = {
    labels: stats.map(s => s.category),
    datasets: [{
      data: stats.map(s => s.total),
      backgroundColor: [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF'
      ],
    }]
  };

  return (
    <div className="app">
      <header className="header">
        <h1>💰 Finance Tracker</h1>
      </header>

      <div className="balance-card">
        <div className="balance-item">
          <span className="label">Баланс</span>
          <span className={`value ${balance.balance >= 0 ? 'positive' : 'negative'}`}>
            {balance.balance.toFixed(2)} ₽
          </span>
        </div>
        <div className="balance-details">
          <div>
            <span className="label">Доходы</span>
            <span className="value income">+{balance.total_income.toFixed(2)} ₽</span>
          </div>
          <div>
            <span className="label">Расходы</span>
            <span className="value expense">-{balance.total_expense.toFixed(2)} ₽</span>
          </div>
        </div>
      </div>

      <button className="add-button" onClick={() => setShowForm(!showForm)}>
        {showForm ? '✕ Отмена' : '+ Добавить транзакцию'}
      </button>

      {showForm && (
        <form className="transaction-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Тип</label>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="expense">Расход</option>
              <option value="income">Доход</option>
            </select>
          </div>
          
          <div className="form-group">
            <label>Сумма</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
            />
          </div>

          <div className="form-group">
            <label>Категория</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Описание (необязательно)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Например: Обед в кафе"
            />
          </div>

          <button type="submit" className="submit-button">Сохранить</button>
        </form>
      )}

      {stats.length > 0 && (
        <div className="stats-section">
          <h2>📊 Расходы по категориям</h2>
          <div className="chart-container">
            <Pie data={chartData} options={{
              responsive: true,
              plugins: {
                legend: {
                  position: 'bottom' as const
                }
              }
            }} />
          </div>
        </div>
      )}

      <div className="transactions-section">
        <h2>📝 Последние транзакции</h2>
        {transactions.length === 0 ? (
          <p className="empty">Нет транзакций</p>
        ) : (
          <div className="transactions-list">
            {transactions.map(t => (
              <div key={t.id} className={`transaction-item ${t.transaction_type}`}>
                <div className="transaction-info">
                  <span className="category">{t.category}</span>
                  {t.description && <span className="description">{t.description}</span>}
                </div>
                <span className={`amount ${t.transaction_type}`}>
                  {t.transaction_type === 'income' ? '+' : '-'}{t.amount.toFixed(2)} ₽
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;