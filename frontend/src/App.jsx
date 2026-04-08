import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import './index.css';
import './App.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function App() {
  const [trendsData, setTrendsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchTrends = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/price-trends');
      const data = await response.json();
      setTrendsData(data);
      setLastUpdated(new Date().toLocaleTimeString());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching trends:', error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
    // Refresh data every 10 seconds for demo purposes
    const interval = setInterval(fetchTrends, 10000);
    return () => clearInterval(interval);
  }, []);

  const getChartOptions = () => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#e2e8f0',
          font: { family: 'Outfit', size: 13, weight: '500' }
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 17, 26, 0.9)',
        titleColor: '#e2e8f0',
        bodyColor: '#94a3b8',
        borderColor: 'rgba(99, 102, 241, 0.3)',
        borderWidth: 1,
        padding: 12,
        boxPadding: 6,
        usePointStyle: true,
        titleFont: { family: 'Outfit', size: 14 },
        bodyFont: { family: 'Outfit', size: 13 }
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
      },
      y: {
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        ticks: { 
          color: '#94a3b8', 
          font: { family: 'Outfit' },
          callback: (value) => '$' + value
        }
      }
    },
    interaction: {
      mode: 'index',
      intersect: false,
    },
  });

  const getChartData = (productName, history, colorIndex) => {
    const colors = [
      { border: '#6366f1', bg: 'rgba(99, 102, 241, 0.2)' },
      { border: '#ec4899', bg: 'rgba(236, 72, 153, 0.2)' },
      { border: '#10b981', bg: 'rgba(16, 185, 129, 0.2)' }
    ];
    const color = colors[colorIndex % colors.length];

    return {
      labels: history.map(item => new Date(item.timestamp).toLocaleTimeString()),
      datasets: [
        {
          label: productName,
          data: history.map(item => item.price),
          borderColor: color.border,
          backgroundColor: color.bg,
          borderWidth: 3,
          pointBackgroundColor: '#0f111a',
          pointBorderColor: color.border,
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: true,
          tension: 0.4 // Smooth curved lines
        }
      ]
    };
  };

  const getKPIs = () => {
    if (!trendsData) return [];
    
    return Object.values(trendsData).map((product) => {
      const history = product.history;
      const currentPrice = history.length > 0 ? history[history.length - 1].price : 0;
      
      let trendText = 'NO CHANGE';
      let trendClass = 'trend-flat';
      
      if (history.length > 1) {
        const previousPrice = history[history.length - 2].price;
        if (currentPrice < previousPrice) {
          trendText = `-$${(previousPrice - currentPrice).toFixed(2)}`;
          trendClass = 'trend-down';
        } else if (currentPrice > previousPrice) {
          trendText = `+$${(currentPrice - previousPrice).toFixed(2)}`;
          trendClass = 'trend-up';
        }
      }
      
      return {
        name: product.name,
        price: currentPrice.toFixed(2),
        trendText,
        trendClass
      };
    });
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p style={{ color: '#94a3b8' }}>Establishing secure connection to Data Nodes...</p>
      </div>
    );
  }

  const kpis = getKPIs();
  const products = trendsData ? Object.values(trendsData) : [];

  return (
    <div className="app-container">
      <header className="header">
        <div>
          <h1>Nexus Price Tracker</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Real-time competitor analytics & autonomous insights
          </p>
        </div>
        <div className="status-badge">
          <div className="status-indicator"></div>
          Daemon Active {lastUpdated && `(Synced: ${lastUpdated})`}
        </div>
      </header>

      <div className="dashboard-grid">
        {kpis.map((kpi, index) => (
          <div className="kpi-card" key={index}>
            <div className="kpi-title">{kpi.name}</div>
            <div className="kpi-value">
              ${kpi.price}
              {kpi.trendText !== 'NO CHANGE' && (
                <span className={`trend-badge ${kpi.trendClass}`}>
                  {kpi.trendText}
                </span>
              )}
            </div>
            {kpi.trendText === 'NO CHANGE' && (
              <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                Price stable since last poll
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="chart-container">
        <div className="chart-header">
          <h2>Market Dynamics</h2>
          <p>Chronological aggregation of tracked entities</p>
        </div>
        <div className="chart-wrapper">
          {products.length > 0 ? (
            <Line 
              options={getChartOptions()} 
              data={{
                labels: products[0].history.map(item => new Date(item.timestamp).toLocaleTimeString()),
                datasets: products.map((prod, index) => getChartData(prod.name, prod.history, index).datasets[0])
              }} 
            />
          ) : (
            <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
              No data gathered yet. Background script is initializing...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
