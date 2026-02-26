const darkModeToggle = document.getElementById('darkModeToggle');
const themeSwitcher = document.getElementById('themeSwitcher');
darkModeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
});
themeSwitcher.addEventListener('click', () => {
    document.body.style.setProperty('--primary-color', getRandomColor());
    document.body.style.setProperty('--secondary-color', getRandomColor());
});
function getRandomColor(){
    return '#' + Math.floor(Math.random()*16777215).toString(16);
}

let expenses = JSON.parse(localStorage.getItem('expenses')) || [];
const expenseForm = document.getElementById('expenseForm');
const expensesTableBody = document.querySelector('#expensesTable tbody');

function updateExpensesTable(){
    expensesTableBody.innerHTML = '';
    expenses.forEach((exp,index)=>{
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${exp.date}</td>
            <td>$${exp.amount}</td>
            <td>${exp.category}</td>
            <td><button onclick="deleteExpense(${index})">❌</button></td>
        `;
        expensesTableBody.appendChild(row);
    });
    updateDashboard();
}
function deleteExpense(index){
    expenses.splice(index,1);
    localStorage.setItem('expenses', JSON.stringify(expenses));
    updateExpensesTable();
}
expenseForm.addEventListener('submit', e=>{
    e.preventDefault();
    const newExp = {
        date: document.getElementById('expenseDate').value,
        amount: parseFloat(document.getElementById('expenseAmount').value),
        category: document.getElementById('expenseCategory').value
    };
    expenses.push(newExp);
    localStorage.setItem('expenses', JSON.stringify(expenses));
    expenseForm.reset();
    updateExpensesTable();
});

const totalExpensesEl = document.getElementById('totalExpenses');
const topCategoryEl = document.getElementById('topCategory');
const fsiValueEl = document.getElementById('fsiValue');

function updateDashboard(){
    // Total
    const total = expenses.reduce((a,b)=>a+b.amount,0);
    totalExpensesEl.textContent = `$${total.toFixed(2)}`;

    const categoryMap = {};
    expenses.forEach(exp=>{
        categoryMap[exp.category] = (categoryMap[exp.category] || 0) + exp.amount;
    });
    const topCategory = Object.keys(categoryMap).reduce((a,b)=>categoryMap[a]>categoryMap[b]?a:b,'-');
    topCategoryEl.textContent = topCategory;

    let fsi = Math.max(0,Math.min(100,100 - (total/1000*100)));
    fsiValueEl.textContent = `FSI: ${fsi.toFixed(0)}`;

    updateFSIChart(fsi);
    updateHeatmapChart();
}

let fsiChart;
function updateFSIChart(fsi){
    const ctx = document.getElementById('fsiChart').getContext('2d');
    if(fsiChart) fsiChart.destroy();
    fsiChart = new Chart(ctx,{
        type:'doughnut',
        data:{
            labels:['FSI','Remaining'],
            datasets:[{
                data:[fsi,100-fsi],
                backgroundColor:[getComputedStyle(document.body).getPropertyValue('--primary-color'),
                                 'rgba(255,255,255,0.1)'],
                borderWidth:0
            }]
        },
        options:{
            responsive:true,
            plugins:{legend:{display:false}},
            cutout:'70%'
        }
    });
}

let heatmapChart;
function updateHeatmapChart(){
    const ctx = document.getElementById('heatmapChart').getContext('2d');
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const weeklyData = days.map(day=>{
        return expenses.filter(exp=>new Date(exp.date).getDay() === days.indexOf(day)).reduce((a,b)=>a+b.amount,0);
    });
    if(heatmapChart) heatmapChart.destroy();
    heatmapChart = new Chart(ctx,{
        type:'bar',
        data:{
            labels:days,
            datasets:[{
                label:'Spending',
                data:weeklyData,
                backgroundColor:weeklyData.map(val=>`rgba(${Math.min(255,val)},${255-Math.min(255,val)},150,0.7)`),
                borderRadius:10
            }]
        },
        options:{responsive:true,plugins:{legend:{display:false}}}
    });
}

let goals = JSON.parse(localStorage.getItem('goals')) || [];
const goalForm = document.getElementById('goalForm');
const goalsContainer = document.getElementById('goalsContainer');

goalForm.addEventListener('submit', e=>{
    e.preventDefault();
    const newGoal = {
        name: document.getElementById('goalName').value,
        target: parseFloat(document.getElementById('goalAmount').value),
        progress: 0
    };
    goals.push(newGoal);
    localStorage.setItem('goals',JSON.stringify(goals));
    goalForm.reset();
    updateGoals();
});

function updateGoals(){
    goalsContainer.innerHTML = '';
    goals.forEach((goal,index)=>{
        const card = document.createElement('div');
        card.className='card';
        card.innerHTML=`
            <h3>${goal.name}</h3>
            <div class="progress-bar">
                <div class="progress" style="width:${goal.progress}%"></div>
            </div>
            <p>${goal.progress.toFixed(0)}% completed</p>
            <button onclick="deleteGoal(${index})">❌</button>
        `;
        goalsContainer.appendChild(card);
    });
}
function deleteGoal(index){
    goals.splice(index,1);
    localStorage.setItem('goals',JSON.stringify(goals));
    updateGoals();
}

const simulationForm = document.getElementById('simulationForm');
const simulationResult = document.getElementById('simulationResult');
simulationForm.addEventListener('submit', e=>{
    e.preventDefault();
    const category = document.getElementById('simCategory').value;
    const change = parseFloat(document.getElementById('simChange').value);
    const affected = expenses.filter(exp=>exp.category===category);
    let message = '';
    if(affected.length===0){
        message = `No expenses found for category "${category}"`;
    } else {
        affected.forEach(exp=>exp.amount += exp.amount*change/100);
        localStorage.setItem('expenses',JSON.stringify(expenses));
        updateExpensesTable();
        message = `Applied ${change}% change to ${affected.length} items in "${category}"`;
    }
    simulationResult.textContent = message;
});
const achievementsContainer = document.getElementById('achievementsContainer');
function updateAchievements(){
    achievementsContainer.innerHTML = '';
    let totalSpent = expenses.reduce((a,b)=>a+b.amount,0);
    let earnedAchievements = [];
    if(totalSpent>0) earnedAchievements.push('First Expense Recorded 💰');
    if(totalSpent>500) earnedAchievements.push('Spent Over $500 🔥');
    if(goals.some(g=>g.progress>=100)) earnedAchievements.push('Goal Completed 🎯');
    earnedAchievements.forEach(text=>{
        const card = document.createElement('div');
        card.className='card';
        card.textContent=text;
        achievementsContainer.appendChild(card);
    });
}

const canvas = document.getElementById('particles-background');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let particlesArray = [];
class Particle {
    constructor(){
        this.x = Math.random()*canvas.width;
        this.y = Math.random()*canvas.height;
        this.size = Math.random()*3+1;
        this.speedX = Math.random()*1-0.5;
        this.speedY = Math.random()*1-0.5;
    }
    update(){
        this.x += this.speedX;
        this.y += this.speedY;
        if(this.x>canvas.width) this.x=0;
        if(this.x<0) this.x=canvas.width;
        if(this.y>canvas.height) this.y=0;
        if(this.y<0) this.y=canvas.height;
    }
    draw(){
        ctx.fillStyle='rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.arc(this.x,this.y,this.size,0,Math.PI*2);
        ctx.fill();
    }
}
function initParticles(){
    particlesArray=[];
    for(let i=0;i<200;i++) particlesArray.push(new Particle());
}
function animateParticles(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    particlesArray.forEach(p=>{p.update(); p.draw();});
    requestAnimationFrame(animateParticles);
}
initParticles();
animateParticles();
window.addEventListener('resize',()=>{
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
});

updateExpensesTable();
updateGoals();
updateAchievements();