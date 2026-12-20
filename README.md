# safextm-poker
SafeXTM 德州扑克游戏

<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SafeXTM Poker</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#10251f;color:white;font-family:Arial,sans-serif;text-align:center}
header{padding:18px;background:#091712;font-size:23px;font-weight:bold}
.info{padding:12px;color:#d5e9d9}
.table{margin:25px auto;width:94%;max-width:430px;height:390px;background:#126447;border:12px solid #69452c;border-radius:48%;display:flex;align-items:center;justify-content:center;position:relative;box-shadow:0 5px 20px #0008}
.center{font-size:18px;line-height:2}
.seat{position:absolute;background:#18362d;border:1px solid #9db9a9;border-radius:12px;padding:8px;font-size:12px;min-width:82px}
.s0{top:-18px;left:35%}.s1{top:35px;right:-18px}.s2{top:140px;right:-25px}.s3{bottom:25px;right:5px}.s4{bottom:-20px;left:35%}.s5{bottom:25px;left:5px}.s6{top:140px;left:-25px}.s7{top:35px;left:-18px}
.cards{font-size:25px;letter-spacing:5px}
button{border:0;border-radius:10px;padding:13px 18px;margin:5px;background:#e8bd62;color:#222;font-weight:bold}
.actions{padding:10px}
.money{font-size:18px;color:#f3d27c}
</style>
</head>
<body>
<header>♠ SafeXTM Poker ♥</header>
<div class="info">8人德州扑克 · 免费虚拟筹码</div>
<div class="table">
<div class="center">
<div>公共牌</div>
<div class="cards" id="community">🂠 🂠 🂠 🂠 🂠</div>
<div class="money">底池：<span id="pot">0</span></div>
</div>
<div class="seat s0">玩家 1<br>1000</div>
<div class="seat s1">玩家 2<br>1000</div>
<div class="seat s2">玩家 3<br>1000</div>
<div class="seat s3">玩家 4<br>1000</div>
<div class="seat s4">你<br><span id="chips">1000</span></div>
<div class="seat s5">玩家 6<br>1000</div>
<div class="seat s6">玩家 7<br>1000</div>
<div class="seat s7">玩家 8<br>1000</div>
</div>
<div class="actions">
<button onclick="act('跟注')">跟注</button>
<button onclick="act('加注')">加注</button>
<button onclick="act('弃牌')">弃牌</button>
<button onclick="act('过牌')">过牌</button>
</div>
<div class="info" id="status">等待开始</div>
<button onclick="startGame()">开始体验</button>
<script>
let chips=1000,pot=0;
function startGame(){
pot=20;
document.getElementById('pot').textContent=pot;
document.getElementById('community').textContent='🂠 🂠 🂠 🂠 🂠';
document.getElementById('status').textContent='体验桌已开始（界面原型）';
}
function act(name){
document.getElementById('status').textContent='你选择了：'+name+'。当前为界面演示。';
}
</script>
</body>
</html>
