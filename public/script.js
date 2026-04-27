const socket = io();
let profitHistory = [];

socket.on('update', data => {
  document.getElementById('price').innerText = data.price.toFixed(2);
  document.getElementById('balance').innerText = data.balance.toFixed(2);
  document.getElementById('ma25').innerText = data.ma25.toFixed(2);
  document.getElementById('atr14').innerText = data.atr14.toFixed(2);
  document.getElementById('mode').innerText = data.mode;
  document.getElementById('lastProfit').innerText = data.lastProfit.toFixed(2);
  document.getElementById('totalProfit').innerText = data.totalProfit.toFixed(2);

  profitHistory.push(data.totalProfit);
  drawChart(profitHistory);
});

function drawChart(profitHistory) {
  const canvas = document.getElementById('profitChart');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (profitHistory.length < 2) return;

  const max = Math.max(...profitHistory);
  const min = Math.min(...profitHistory);
  const scaleY = canvas.height / (max - min || 1);
  const scaleX = canvas.width / (profitHistory.length - 1);

  ctx.beginPath();
  ctx.moveTo(0, canvas.height - (profitHistory[0]-min)*scaleY);
  for (let i=1;i<profitHistory.length;i++){
    ctx.lineTo(i*scaleX, canvas.height - (profitHistory[i]-min)*scaleY);
  }
  ctx.strokeStyle = 'green';
  ctx.stroke();
}