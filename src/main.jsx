import React,{useEffect,useRef,useState} from 'react';
import{createRoot}from'react-dom/client';
import{createChart,ColorType,CandlestickSeries}from'lightweight-charts';
import{Activity,Bell,BookOpen,BriefcaseBusiness,CalendarDays,ChartNoAxesCombined,ChevronDown,ChevronRight,Code2,Compass,Filter,Globe,Grid2X2,Layers3,LayoutDashboard,Maximize2,Minimize2,Menu,Moon,MoreHorizontal,Newspaper,Search,SlidersHorizontal,Sun,TrendingDown,TrendingUp,Zap}from'lucide-react';
import './style.css';
import StrategyStudio from './strategy/StrategyStudio';
import { generateDailyLevels } from './strategy/dailyLevelsEngine';
import { HEATMAP_UNIVERSES } from './heatmap/universes';
const NAV=[['Dashboard',LayoutDashboard],['Premarket',Sun],['Equity',Layers3],['Indices',ChartNoAxesCombined],['Options',Grid2X2],['F&O',Zap],['Insights',Compass],['News',Newspaper],['Strategy Studio',Code2]];
const SIDE=[['Watchlist',SlidersHorizontal],['Heatmap',Grid2X2],['Screener',Filter],['Market Map',Globe],['FII / DII',Activity],['Economy',BriefcaseBusiness],['Calendar',CalendarDays],['Trading Journal',BookOpen]];

const newsData=[
 {tag:'GLOBAL',time:'2 min ago',impact:'HIGH',title:'Global markets assess the latest central-bank commentary',body:'Investors weigh policy signals, bond yields and the path of interest rates.'},
 {tag:'ECONOMY',time:'12 min ago',impact:'MEDIUM',title:'India macro data remains in focus ahead of key releases',body:'Traders monitor growth, inflation and activity indicators for directional cues.'},
 {tag:'COMMODITIES',time:'18 min ago',impact:'MEDIUM',title:'Crude oil slips as demand outlook remains uncertain',body:'Energy markets react to updated demand expectations and supply headlines.'},
 {tag:'MARKET',time:'26 min ago',impact:'HIGH',title:'Institutional flows remain on traders’ watchlist',body:'Cash-market activity and derivatives positioning may shape near-term sentiment.'},
 {tag:'POLICY',time:'41 min ago',impact:'MEDIUM',title:'RBI commentary keeps liquidity and rates in focus',body:'Market participants parse policy communication for implications across sectors.'},
 {tag:'CORPORATE',time:'54 min ago',impact:'LOW',title:'Earnings calendar: companies to watch this week',body:'A compact look at upcoming corporate events and scheduled announcements.'}
];

const movers=[['RELIANCE','2,948.50','+18.40','+0.63%'],['HDFCBANK','1,688.20','+10.15','+0.61%'],['ICICIBANK','1,321.90','+8.75','+0.67%'],['LT','3,467.00','+21.50','+0.62%'],['INFY','1,642.80','+12.10','+0.74%']];
const losers=[['TATASTEEL','142.80','-2.10','-1.45%'],['ONGC','256.40','-4.90','-1.92%'],['BPCL','316.25','-5.30','-1.65%'],['GRASIM','2,698.70','-38.50','-1.41%'],['WIPRO','298.10','-2.60','-0.86%']];
const global=[['🇺🇸','Dow Jones','44,938.31','+0.41%'],['🇺🇸','S&P 500','6,101.24','+0.47%'],['🇺🇸','Nasdaq','19,862.54','+0.55%'],['🇪🇺','DAX','19,445.36','+0.32%'],['🇯🇵','Nikkei 225','38,420.14','+0.71%'],['🇭🇰','Hang Seng','26,809.14','+0.63%']];
const sectors=[['IT','+1.38%'],['Banking','+0.68%'],['Auto','+0.54%'],['FMCG','+0.27%'],['Pharma','+0.49%'],['Metal','-0.36%'],['Energy','-0.18%'],['Realty','+0.63%']];

const fmt=v=>Number(v).toLocaleString('en-IN',{maximumFractionDigits:2});

const TIMEFRAME_CONFIG={
 '1m':{interval:'ONE_MINUTE',days:5,seconds:60},
 '5m':{interval:'FIVE_MINUTE',days:5,seconds:300},
 '15m':{interval:'FIFTEEN_MINUTE',days:5,seconds:900},
 '1D':{interval:'ONE_DAY',days:30,seconds:86400}
};

function getCandleTime(date,timeframe){
 const seconds=Math.floor(date.getTime()/1000);
 const config=TIMEFRAME_CONFIG[timeframe]||TIMEFRAME_CONFIG['1m'];

 if(timeframe==='1D'){
  const indiaOffset=19800;
  return Math.floor((seconds+indiaOffset)/86400)*86400-indiaOffset;
 }

 const indiaOffset=19800;
 const sessionStart=33300;
 return Math.floor((seconds+indiaOffset-sessionStart)/config.seconds)*config.seconds+sessionStart-indiaOffset;
}

function SectorStrip(){
 return <section className="panel" style={{marginTop:16,padding:16}}>
  <h3>Sector performance</h3>
  <div style={{display:'flex',gap:18,flexWrap:'wrap'}}>
   {sectors.map(([name,change])=>
    <span key={name}>{name} <b style={{color:change.startsWith('-')?'#ff6572':'#00d68b'}}>{change}</b></span>
   )}
  </div>
 </section>;
}

function Chart({
  liveTick,
  symbol,
  timeframe,
  levels = [],
  manualLevels = []
}){
 const ref=useRef(null);
 const chartRef=useRef(null);
 const candleRef=useRef(null);
 const currentCandleRef=useRef(null);
 const [historyStatus,setHistoryStatus]=useState('Loading history...');

 useEffect(()=>{
  if(!ref.current)return;

  const chart=createChart(ref.current,{
   width:ref.current.clientWidth,
   height:260,
   layout:{
    background:{type:ColorType.Solid,color:'#0a1217'},
    textColor:'#91a2a9',
    fontFamily:'JetBrains Mono',
    fontSize:10,

   },
   grid:{
    vertLines:{color:'#14232a'},
    horzLines:{color:'#14232a'}
   },
   rightPriceScale:{borderColor:'#263840'},
   timeScale:{
    borderColor:'#263840',
    timeVisible:true,
    secondsVisible:false
   },
   crosshair:{mode:1}
  });

  const candle=chart.addSeries(CandlestickSeries,{
   upColor:'#00d68b',
   downColor:'#ff6572',
   borderUpColor:'#00d68b',
   borderDownColor:'#ff6572',
   wickUpColor:'#00d68b',
   wickDownColor:'#ff6572'
  });

  chartRef.current=chart;
  candleRef.current=candle;

  const ro=new ResizeObserver(()=>{
   if(ref.current){
 chart.applyOptions({
  width:ref.current.clientWidth,
  height:ref.current.clientHeight
 });
}
  });

  ro.observe(ref.current);

  return()=>{
   ro.disconnect();
   chart.remove();
   chartRef.current=null;
   candleRef.current=null;
   currentCandleRef.current=null;
  };
 },[]);
 
 // DAILY LEVELS OVERLAY
 useEffect(() => {
  const series = candleRef.current;
  if (!series) return;

  const allLevels = [...levels, ...manualLevels];
  const priceLines = [];

  allLevels.forEach((item) => {
   const price = Number(item.price);
   if (!Number.isFinite(price) || price <= 0) return;

   const label = String(
    item.shortName || item.name || "Level"
   ).toUpperCase();

   const isYesterday =
    label.includes("YST HIGH") ||
    label.includes("YST LOW") ||
    label.includes("YESTERDAY HIGH") ||
    label.includes("YESTERDAY LOW");

   const isYesterdayHigh =
    label.includes("YST HIGH") ||
    label.includes("YESTERDAY HIGH");

   const isYesterdayLow =
    label.includes("YST LOW") ||
    label.includes("YESTERDAY LOW");

   const isRound = label.includes("ROUND");

   const lineStyle = isYesterday
    ? 1
    : isRound
    ? 0
    : item.style === "dashed"
    ? 2
    : item.style === "dotted"
    ? 1
    : 0;

   const line = series.createPriceLine({
    price,
    color: isYesterday
     ? "#ffffff"
     : isRound
     ? "#5795ff"
     : item.color || "#5795ff",
    lineWidth: item.highlighted ? 3 : 2,
    lineStyle,
    axisLabelVisible: true,
    title: isYesterday
     ? isYesterdayHigh
       ? "YST HIGH"
       : "YST LOW"
     : isRound
     ? ""
     : item.shortName || item.name || "Level"
   });

   priceLines.push(line);
  });

  return () => {
   priceLines.forEach((line) => {
    series.removePriceLine(line);
   });
  };
 }, [levels, manualLevels]);
 useEffect(()=>{
  let cancelled=false;

  async function loadHistory(){
    if(!candleRef.current)return;

    candleRef.current.setData([]);
   currentCandleRef.current=null;
   setHistoryStatus('Loading history...');

   const config=TIMEFRAME_CONFIG[timeframe]||TIMEFRAME_CONFIG['1m'];

   const url=`https://retail-bloomberg-2.onrender.com/api/v1/market/candles?symbol=${encodeURIComponent(symbol)}&interval=${config.interval}&days=${config.days}`;

   try{
    let response=null;

    for(let attempt=0;attempt<3;attempt++){
     if(cancelled)return;

     try{
      response=await fetch(url);
      if(response.ok)break;

      if(![502,503,504].includes(response.status)){
       throw new Error(`Historical API error: ${response.status}`);
      }

      if(attempt<2){
       setHistoryStatus(`Server busy. Retry ${attempt+1}/2...`);
       await new Promise(resolve=>setTimeout(resolve,1500));
      }
     }catch(error){
      if(error.message.startsWith('Historical API error:'))throw error;
      if(attempt===2)throw error;

      setHistoryStatus(`Connection retry ${attempt+1}/2...`);
      await new Promise(resolve=>setTimeout(resolve,1500));
     }
    }

    if(!response||!response.ok){
     throw new Error(`Historical API error: ${response?.status||'No response'}`);
    }

    const result=await response.json();
    if(cancelled)return;

    const candles=(result.candles||[])
     .map(c=>({
      time:Number(c.time),
      open:Number(c.open),
      high:Number(c.high),
      low:Number(c.low),
      close:Number(c.close)
     }))
     .filter(c=>
      Number.isFinite(c.time)&&
      Number.isFinite(c.open)&&
      Number.isFinite(c.high)&&
      Number.isFinite(c.low)&&
      Number.isFinite(c.close)
     )
     .sort((a,b)=>a.time-b.time);

    if(cancelled)return;

    if(candles.length){
     candleRef.current.setData(candles);
     currentCandleRef.current=candles[candles.length-1];
     chartRef.current?.timeScale().fitContent();
     setHistoryStatus(`${candles.length} ${timeframe} candles loaded`);
    }else{
     setHistoryStatus('API returned 0 candles');
    }

    console.log(`${symbol} ${timeframe}: ${candles.length} historical candles loaded`);

   }catch(error){
    if(!cancelled){
     setHistoryStatus('ERROR: '+error.message);
     console.error('Historical candle loading failed:',error);
    }
   }
  }

  loadHistory();
  return()=>{cancelled=true};
 },[symbol,timeframe]);

 useEffect(()=>{
  if(!liveTick||!candleRef.current)return;

  const price=Number(liveTick.price);
  if(!Number.isFinite(price)||price<=0)return;

  const stamp=liveTick.received_at?new Date(liveTick.received_at):new Date();
  if(!Number.isFinite(stamp.getTime()))return;

  const epoch=getCandleTime(stamp,timeframe);
  const current=currentCandleRef.current;
  if(!Number.isFinite(epoch))return;

  if(!current||epoch>current.time){
   const next={time:epoch,open:price,high:price,low:price,close:price};
   currentCandleRef.current=next;
   candleRef.current.update(next);
  }else if(epoch===current.time){
   const next={
    ...current,
    high:Math.max(current.high,price),
    low:Math.min(current.low,price),
    close:price
   };
   currentCandleRef.current=next;
   candleRef.current.update(next);
  }
 },[liveTick,symbol,timeframe]);

 return <div>
  <div className="chart" ref={ref} style={{height:260}}/>
 </div>;
}


function OptionChain({ ticks }) {
 const API = 'https://retail-bloomberg-2.onrender.com';

 const [underlying, setUnderlying] = useState('NIFTY');
 const [expiry, setExpiry] = useState('');
 const [expiries, setExpiries] = useState([]);
 const [contracts, setContracts] = useState([]);
 const [greeks, setGreeks] = useState([]);
 const [tab, setTab] = useState('chain');
 const [range, setRange] = useState(20);
 const [loading, setLoading] = useState(false);
 const [message, setMessage] = useState('Loading...');
 const [lastUpdated, setLastUpdated] = useState(null);
 const [showOI, setShowOI] = useState(true);
 const [showVolume, setShowVolume] = useState(true);
 const [showIV, setShowIV] = useState(true);
 const [showGreeks, setShowGreeks] = useState(false);
 const [refreshKey, setRefreshKey] = useState(0);

 const indexToken = underlying === 'NIFTY'
  ? '99926000'
  : '99926009';


 const indexPrice = Number(ticks[indexToken]?.price) || 0;

 const [indexHistory, setIndexHistory] = useState([]);

 useEffect(() => {
  if (!indexPrice) return;

  setIndexHistory(previous => {
   const next = [...previous, indexPrice].slice(-30);
   return next;
  });
 }, [indexPrice, underlying]);

 const sparklinePoints = indexHistory.length > 1
  ? indexHistory.map((price, i) => {
     const min = Math.min(...indexHistory);
     const max = Math.max(...indexHistory);
     const spread = max - min || 1;
     const x = (i / (indexHistory.length - 1)) * 100;
     const y = 30 - ((price - min) / spread) * 26;
     return `${x},${y}`;
    }).join(' ')
  : '';

 const fmt = value => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
   return '—';
  }
  return Number(value).toLocaleString('en-IN', {
   maximumFractionDigits: 2
  });
 };

 const fmtCompact = value => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
   return '—';
  }
  const n = Number(value);
  if (Math.abs(n) >= 10000000) return (n / 10000000).toFixed(2) + 'Cr';
  if (Math.abs(n) >= 100000) return (n / 100000).toFixed(2) + 'L';
  if (Math.abs(n) >= 1000) return (n / 1000).toFixed(1) + 'K';
  return fmt(n);
 };

 // Load expiry list
 useEffect(() => {
  let cancelled = false;

  async function loadExpiries() {
   setExpiry('');
   setContracts([]);
   setGreeks([]);
   setMessage('Loading expiries...');

   try {
    const response = await fetch(
     `${API}/api/v1/options/expiries?underlying=${underlying}`
    );

    if (!response.ok) throw new Error(`Expiry API ${response.status}`);

    const result = await response.json();
    const list = Array.isArray(result)
     ? result
     : result.expiries || [];

    const valid = list
     .map(item => typeof item === 'string' ? item : item.expiry)
     .filter(Boolean)
     .sort();

    if (cancelled) return;

    setExpiries(valid);
    if (valid.length) setExpiry(valid[0]);
    else setMessage('No expiries available');
   } catch (error) {
    if (!cancelled) setMessage(error.message);
   }
  }

  loadExpiries();
  return () => { cancelled = true; };
 }, [underlying, refreshKey]);

 // Load contracts and Greeks
 useEffect(() => {
  if (!expiry) return;

  let cancelled = false;

  async function loadData() {
   setLoading(true);
   setContracts([]);
   setGreeks([]);
   setMessage('Loading contracts and Greeks...');

   try {
    const [contractResponse, greekResponse] = await Promise.all([
     fetch(`${API}/api/v1/options/contracts?underlying=${underlying}&expiry=${expiry}`),
     fetch(`${API}/api/v1/options/greeks?underlying=${underlying}&expiry=${expiry}`)
    ]);

    if (!contractResponse.ok) {
     throw new Error(`Contracts API ${contractResponse.status}`);
    }

    const contractResult = await contractResponse.json();
    const contractList = Array.isArray(contractResult)
     ? contractResult
     : contractResult.contracts || [];

    if (cancelled) return;

    setContracts(contractList);
    setMessage(`${contractList.length} contracts loaded`);

    if (greekResponse.ok) {
     const greekResult = await greekResponse.json();
     if (!cancelled) setGreeks(greekResult.greeks || []);
    }

    if (!cancelled) setLastUpdated(new Date());
   } catch (error) {
    if (!cancelled) setMessage(error.message);
   } finally {
    if (!cancelled) setLoading(false);
   }
  }

  loadData();
  return () => { cancelled = true; };
 }, [underlying, expiry, refreshKey]);

 const strikes = [...new Set(
  contracts.map(item => Number(item.strike))
 )].filter(Number.isFinite).sort((a, b) => a - b);

 const atmStrike = indexPrice && strikes.length
  ? strikes.reduce((closest, strike) =>
     Math.abs(strike - indexPrice) < Math.abs(closest - indexPrice)
      ? strike : closest
    , strikes[0])
  : null;

 const atmIndex = atmStrike === null ? -1 : strikes.indexOf(atmStrike);

 const visibleStrikes = atmIndex >= 0
  ? strikes.slice(
     Math.max(0, atmIndex - range),
     atmIndex + range + 1
    )
  : [];

 const visibleContracts = contracts.filter(item =>
  visibleStrikes.includes(Number(item.strike))
 );

 const visibleTokenKey = visibleContracts
  .map(item => String(item.token))
  .join(',');

 // Subscribe to visible option tokens
 useEffect(() => {
  if (!visibleTokenKey || atmStrike === null) return;

  const tokens = visibleTokenKey.split(',').filter(Boolean);

  fetch(`${API}/api/v1/market/subscribe`, {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({
    exchange: 'NFO',
    tokens,
    mode: 3
   })
  })
   .then(response => {
    if (!response.ok) throw new Error(`Subscription API ${response.status}`);
    return response.json();
   })
   .then(result => console.log('Option chain subscription:', result))
   .catch(error => console.error('Option subscription failed:', error));

 }, [visibleTokenKey, atmStrike]);

 const contractMap = {};
 contracts.forEach(item => {
  contractMap[`${Number(item.strike)}:${item.option_type}`] = item;
 });

 const greekMap = {};
 greeks.forEach(item => {
  greekMap[`${Number(item.strike)}:${item.option_type}`] = item;
 });

 function getData(strike, type) {
  const contract = contractMap[`${strike}:${type}`];
  if (!contract) return null;

  const tick = ticks[String(contract.token)];
  const raw = tick?.raw || tick || {};
  const greek = greekMap[`${strike}:${type}`] || {};

  return {
   token: contract.token,
   ltp: tick?.price ?? raw.last_traded_price ?? null,
   oi: raw.open_interest ?? raw.openInterest ?? null,
   volume: raw.volume_trade_for_the_day ?? raw.volume ?? null,
   iv: greek.iv ?? null,
   delta: greek.delta ?? null,
   gamma: greek.gamma ?? null,
   theta: greek.theta ?? null,
   vega: greek.vega ?? null
  };
 }

 const rows = visibleStrikes.map(strike => ({
  strike,
  ce: getData(strike, 'CE'),
  pe: getData(strike, 'PE')
 }));

 const totalCE = contracts
  .filter(item => item.option_type === 'CE')
  .reduce((sum, item) => {
   const data = getData(Number(item.strike), 'CE');
   return sum + (Number(data?.oi) || 0);
  }, 0);

 const totalPE = contracts
  .filter(item => item.option_type === 'PE')
  .reduce((sum, item) => {
   const data = getData(Number(item.strike), 'PE');
   return sum + (Number(data?.oi) || 0);
  }, 0);

 const pcr = totalCE > 0 ? totalPE / totalCE : null;

 // Max Pain estimation from available live OI
 const maxPain = strikes.length
  ? strikes.map(candidate => {
     let pain = 0;
     contracts.forEach(item => {
      const strike = Number(item.strike);
      const data = getData(strike, item.option_type);
      const oi = Number(data?.oi) || 0;

      if (item.option_type === 'CE') {
       pain += Math.max(0, candidate - strike) * oi;
      } else {
       pain += Math.max(0, strike - candidate) * oi;
      }
     });
     return { strike: candidate, pain };
    }).reduce((best, item) => item.pain < best.pain ? item : best, {pain:Infinity})
  : null;

 const ceMaxOI = contracts
  .filter(item => item.option_type === 'CE')
  .map(item => ({strike:Number(item.strike), oi:Number(getData(Number(item.strike),'CE')?.oi)||0}))
  .reduce((best,item)=>item.oi>best.oi?item:best,{oi:0});

 const peMaxOI = contracts
  .filter(item => item.option_type === 'PE')
  .map(item => ({strike:Number(item.strike), oi:Number(getData(Number(item.strike),'PE')?.oi)||0}))
  .reduce((best,item)=>item.oi>best.oi?item:best,{oi:0});

 const tabButton = (id, label) => (
  <button
   key={id}
   className={tab === id ? 'active' : ''}
   onClick={() => setTab(id)}
  >
   {label}
  </button>
 );

 const toggleButton = (value, setter, label) => (
  <button
   className={value ? 'active' : ''}
   onClick={() => setter(!value)}
  >
   {label}
  </button>
 );

 return (
 
   <section className="panel option-chain-panel">

       {/* Redesigned Option Chain Header */}
    <div className="oc-reference-header">

     <div className="oc-reference-top">

           <div className="oc-reference-title">
       <h2>Option Chain</h2>
       <span className="option-chain-status">
        <span className={indexPrice ? 'dot live' : 'dot'} />
        {indexPrice ? 'LIVE' : 'WAITING'}
       </span>
      </div>

      <div className="oc-reference-actions">

       <div className="option-chain-underlying">
        {['NIFTY','BANKNIFTY'].map(name => (
         <button
          key={name}
          className={underlying === name ? 'active' : ''}
          onClick={() => setUnderlying(name)}
         >
          {name === 'NIFTY' ? 'NIFTY 50' : name}
         </button>
        ))}
       </div>

       <div className="option-chain-tabs">
        {tabButton('chain','Option Chain')}
        {tabButton('oi','OI Analysis')}
        {tabButton('greeks','Greeks')}
        {tabButton('strategy','Strategy')}
       </div>

       <button
        className="oc-header-refresh"
        onClick={() => setRefreshKey(value => value + 1)}
       >
        ↻
       </button>

      </div>
     </div>

     {/* Overview metrics */}
     <div className="option-chain-summary">

      <div className="oc-metric oc-index-metric">
       <div className="oc-index-value">
        <div>
         <span>INDEX LTP</span>
         <b>{fmt(indexPrice || null)}</b>
        </div>

        <svg
         className="oc-index-sparkline"
         viewBox="0 0 100 34"
         preserveAspectRatio="none"
        >
         {sparklinePoints && (
          <polyline
           points={sparklinePoints}
           fill="none"
           stroke="#16c784"
           strokeWidth="2"
           strokeLinecap="round"
           strokeLinejoin="round"
          />
         )}
        </svg>
       </div>
      </div>

      <div className="oc-metric">
       <span>ATM STRIKE</span>
       <b>{fmt(atmStrike)}</b>
      </div>

      <div className="oc-metric">
       <span>PCR (OI)</span>
       <b>{fmt(pcr)}</b>
      </div>

      <div className="oc-metric">
       <span>MAX PAIN</span>
       <b>{fmt(maxPain?.strike)}</b>
      </div>

      <div className="oc-metric ce-metric">
       <span>TOTAL CE OI</span>
       <b>{fmtCompact(totalCE)}</b>
      </div>

      <div className="oc-metric pe-metric">
       <span>TOTAL PE OI</span>
       <b>{fmtCompact(totalPE)}</b>
      </div>

           <div className="oc-metric oc-expiry-summary">
       <span>EXPIRY</span>
       <select
        value={expiry}
        onChange={event => setExpiry(event.target.value)}
        disabled={!expiries.length}
       >
        {expiries.map(date => (
         <option key={date} value={date}>{date}</option>
        ))}
       </select>
      </div></div>

    </div>

   {loading && <div className="option-chain-message">Loading market data...</div>}
{tab === 'chain' && (
   <div className="oc-main-layout">
      <div className="option-chain-controls">
       <div className="strike-range-control">
        <span>STRIKES</span>
        {[10,20,30,50].map(value => (
         <button
          key={value}
          className={range === value ? 'active' : ''}
          onClick={() => setRange(value)}
         >
          ±{value}
         </button>
        ))}
       </div>

       <div className="data-toggle-control">
        {toggleButton(showOI,setShowOI,'OI')}
        {toggleButton(showVolume,setShowVolume,'Volume')}
        {toggleButton(showIV,setShowIV,'IV')}
        {toggleButton(showGreeks,setShowGreeks,'Greeks')}
       </div>
      </div>

        
      <div className="option-chain-scroll">
       <table className="option-chain-table">
        <thead>
                <tr>
         <th colSpan={showOI + showVolume + showIV + showGreeks + 1} className="ce-heading">CALLS (CE)</th>
         <th className="strike-heading">STRIKE</th>
         <th colSpan={showOI + showVolume + showIV + showGreeks + 1} className="pe-heading">PUTS (PE)</th>
        </tr> 
         <tr>
          <th>LTP</th>
          {showOI && <th>OI</th>}
          
          {showVolume && <th>VOL</th>}
          {showIV && <th>IV</th>}
          {showGreeks && <th>DELTA</th>}
          <th>PRICE</th>
          {showGreeks && <th>DELTA</th>}
          {showIV && <th>IV</th>}
          {showVolume && <th>VOL</th>}
          {showOI && <th>OI</th>}
          <th>LTP</th>
         </tr>
        </thead>
        <tbody>
         {rows.map(({strike,ce,pe}) => (
          <tr key={strike} className={strike === atmStrike ? 'atm-row' : ''}>
           <td className="ce-value">{fmt(ce?.ltp)}</td>
           {showOI && <td>{fmtCompact(ce?.oi)}</td>}
           {showVolume && <td>{fmtCompact(ce?.volume)}</td>}
           {showIV && <td>{fmt(ce?.iv)}</td>}
           {showGreeks && <td>{fmt(ce?.delta)}</td>}

           <td className="strike-value">
            {fmt(strike)}
            {strike === atmStrike && <small> ATM</small>}
           </td>

           {showGreeks && <td>{fmt(pe?.delta)}</td>}
           {showIV && <td>{fmt(pe?.iv)}</td>}
           {showVolume && <td>{fmtCompact(pe?.volume)}</td>}
           {showOI && <td>{fmtCompact(pe?.oi)}</td>}
           <td className="pe-value">{fmt(pe?.ltp)}</td>
          </tr>
         ))}
        </tbody>
       </table>
      </div>
   

     <aside className="oc-side-analytics">

  <div className="oc-side-card reference-buildup">
    <div className="oc-side-title">OI Buildup</div>

    <div className="buildup-row">
      <span><i className="buildup-dot green" />Long Buildup</span>
      <strong>—</strong>
    </div>

    <div className="buildup-row">
      <span><i className="buildup-dot green" />Short Covering</span>
      <strong>—</strong>
    </div>

    <div className="buildup-row">
      <span><i className="buildup-dot red" />Short Buildup</span>
      <strong>—</strong>
    </div>

    <div className="buildup-row">
      <span><i className="buildup-dot red" />Long Unwinding</span>
      <strong>—</strong>
    </div>
  </div>

  <div className="oc-side-card reference-iv">
    <div className="oc-side-title">IV</div>

    <div className="reference-iv-value">
      <strong>
        {fmt(
          (
            Number(greekMap[`${atmStrike}:CE`]?.iv || 0) +
            Number(greekMap[`${atmStrike}:PE`]?.iv || 0)
          ) / 2 || null
        )}%
      </strong>
      <span>ATM</span>
    </div>

    <div className="reference-iv-chart">
      <svg viewBox="0 0 200 55" preserveAspectRatio="none">
        <polyline
          points="0,40 15,32 30,36 45,20 60,26 75,16 90,24 105,18 120,30 135,23 150,27 165,17 180,22 200,14"
          fill="none"
          stroke="#16c784"
          strokeWidth="2"
        />
      </svg>
    </div>

    <small>ATM implied volatility</small>
  </div>

  <div className="reference-updated">
    <span className="dot live" />
    Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString('en-IN') : '—'}

    <button
      onClick={() => setRefreshKey(value => value + 1)}
      title="Refresh"
    >
      ↻
    </button>
  </div>

</aside>
    </div>
   )}
   {/* OI analytics */}
   {tab === 'oi' && (
    <div className="oi-analytics-layout">
     <div className="oi-analytics-card">
      <span>CALL OI</span>
      <strong className="ce-value">{fmtCompact(totalCE)}</strong>
      <small>Highest OI strike: {ceMaxOI.oi ? fmt(ceMaxOI.strike) : '—'}</small>
     </div>
     <div className="oi-analytics-card">
      <span>PUT OI</span>
      <strong className="pe-value">{fmtCompact(totalPE)}</strong>
      <small>Highest OI strike: {peMaxOI.oi ? fmt(peMaxOI.strike) : '—'}</small>
     </div>
     <div className="oi-analytics-card">
      <span>PCR (OI)</span>
      <strong>{fmt(pcr)}</strong>
      <small>Put OI divided by Call OI</small>
     </div>
     <div className="oi-analytics-card">
      <span>MAX PAIN</span>
      <strong>{fmt(maxPain?.strike)}</strong>
      <small>Estimated from available contract OI</small>
     </div>


<div className="oi-distribution">
  <div className="oi-distribution-title">
   <span>CALL OI</span>
   <span>STRIKE</span>
   <span>PUT OI</span>
  </div>

  {rows.map(({strike,ce,pe}) => {
   const callOI = Number(ce?.oi) || 0;
   const putOI = Number(pe?.oi) || 0;

   const maxCallOI = Math.max(
    ...rows.map(row => Number(row.ce?.oi) || 0),
    1
   );

   const maxPutOI = Math.max(
    ...rows.map(row => Number(row.pe?.oi) || 0),
    1
   );

   const callIntensity = (callOI / maxCallOI) * 100;
   const putIntensity = (putOI / maxPutOI) * 100;

   return (
    <div
     key={strike}
     className={`oi-heatmap-row ${strike === atmStrike ? 'atm-row' : ''}`}
    >
     <div className="oi-heatmap-cell call-heat">
      <div
       className="oi-heat-fill call-fill"
       style={{width:`${callIntensity}%`}}
      />
      <span>{fmtCompact(callOI)}</span>
     </div>

     <b className="oi-heat-strike">
      {fmt(strike)}
      {strike === atmStrike && <small> ATM</small>}
     </b>

     <div className="oi-heatmap-cell put-heat">
      <div
       className="oi-heat-fill put-fill"
       style={{width:`${putIntensity}%`}}
      />
      <span>{fmtCompact(putOI)}</span>
     </div>
    </div>
   );
  })}
 </div>

     <div className="option-chain-message">
      OI Change and buildup classifications require a reliable previous-OI and price baseline.
      They are not estimated without that baseline.
     </div>
    </div>
   )}

   {/* Greeks */}
   {tab === 'greeks' && (
    <div className="option-chain-scroll">
     <table className="option-chain-table">
      <thead>
       <tr>
        <th>STRIKE</th>
        <th>TYPE</th>
        <th>DELTA</th>
        <th>GAMMA</th>
        <th>THETA</th>
        <th>VEGA</th>
        <th>IV</th>
       </tr>
      </thead>
      <tbody>
       {greeks.filter(item => visibleStrikes.includes(Number(item.strike)))
        .map((item,index) => (
         <tr key={`${item.strike}-${item.option_type}-${index}`}>
          <td>{fmt(item.strike)}</td>
          <td>{item.option_type}</td>
          <td>{fmt(item.delta)}</td>
          <td>{fmt(item.gamma)}</td>
          <td>{fmt(item.theta)}</td>
          <td>{fmt(item.vega)}</td>
          <td>{fmt(item.iv)}</td>
         </tr>
        ))}
      </tbody>
     </table>
    </div>
   )}

   {/* Strategy builder */}
   {tab === 'strategy' && (
    <div className="option-chain-message">
     Strategy Builder workspace — strategy payoff integration is the next development stage.
    </div>
   )}

   {/* Footer */}
   <div className="option-chain-footer">
    <span>{message}</span>
    <span>{greeks.length ? 'Greeks loaded' : 'Greeks unavailable'}</span>
    <span>
     Updated: {lastUpdated ? lastUpdated.toLocaleTimeString('en-IN') : '—'}
    </span>
   </div>

  </section>
 );
}
function LiveNewsFeed({ category, title, subtitle }) {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadNews() {
      try {
        const response = await fetch(
          `https://retail-bloomberg-2.onrender.com/api/v1/premarket/news?category=${category}`
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        if (active) {
          setNews(data.articles || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load news');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadNews();

    return () => {
      active = false;
    };
  }, [category]);

  return (
    <div>
      <span className="eyebrow">{title}</span>
      <h3>{subtitle}</h3>

      {loading && <p>Loading live news...</p>}

      {error && (
        <p style={{ color: '#ff6572' }}>
          News feed error: {error}
        </p>
      )}

      {!loading && !error && news.length === 0 && (
        <p>No relevant headlines found.</p>
      )}

      <div className="premarket-trigger-list">
        {news.map((item, index) => (
          <div className="premarket-trigger-item" key={item.link || index}>
            <div className="premarket-trigger-top">
              <span className="premarket-trigger-category">
                {item.source || 'News'}
              </span>
              <span className="premarket-impact">
                {item.priority || 'NEWS'}
              </span>
            </div>

            <strong>{item.title}</strong>

            <p>
              {item.age_hours != null
                ? `${item.age_hours} hours ago`
                : ''}
            </p>

            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Read article ↗
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
function PremarketUI(){
 const panel={
  background:'linear-gradient(145deg,#0d171d,#0a1116)',
  border:'1px solid #20323a',
  borderRadius:14,
  padding:16
 };
 const muted={color:'#91a2a9',fontSize:11};
 const green={color:'#00d68b'};
 const red={color:'#ff6572'};

 const markets=[
  ['🇺🇸','S&P 500','+0.74%'],
  ['🇺🇸','NASDAQ','+0.92%'],
  ['🇺🇸','DOW JONES','+0.61%'],
  ['🇯🇵','NIKKEI','+0.68%'],
  ['🇭🇰','HANG SENG','+0.39%'],
  ['🇪🇺','DAX','+0.32%']
 ];

 const indicators=[
  ['INDIA VIX','—'],
  ['USD / INR','—'],
  ['CRUDE OIL','—'],
  ['GOLD','—'],
  ['DXY','—'],
  ['US 10Y','—']
 ];

 const levels=[
  ['NIFTY 50','R1','—','R2','—','S1','—','S2','—'],
  ['BANKNIFTY','R1','—','R2','—','S1','—','S2','—']
 ];

 return <div className="premarket-workspace">

  <div className="premarket-heading">
   <div>
    <span className="eyebrow">PULSE INTELLIGENCE</span>
    <h1>Pre-Market Intelligence</h1>
    <p style={muted}>
     Evidence-driven market outlook before the opening bell
    </p>
   </div>
   <div className="premarket-tag">
    PRE-MARKET ANALYSIS
   </div>
  </div>

  <div className="premarket-grid">

   <section className="premarket-bias-card">
    <div className="eyebrow">OVERALL MARKET BIAS</div>
    <h2>Awaiting data</h2>
    <p>
     Market outlook will be generated after data
     integration and signal analysis.
    </p>

    <div className="premarket-scenarios">
     <div>
      <span style={green}>▲ Bullish</span>
      <strong>—</strong>
     </div>
     <div>
      <span style={{color:'#f5c451'}}>↔ Range</span>
      <strong>—</strong>
     </div>
     <div>
      <span style={red}>▼ Bearish</span>
      <strong>—</strong>
     </div>
    </div>
   </section>

   <section className="premarket-panel">
    <div className="eyebrow">EXPECTED OPENING</div>
    <h3>NIFTY 50</h3>
    <div className="premarket-value">—</div>
    <p style={muted}>Expected opening range</p>
   </section>

   <section className="premarket-panel">
    <div className="eyebrow">EXPECTED OPENING</div>
    <h3>BANKNIFTY</h3>
    <div className="premarket-value">—</div>
    <p style={muted}>Expected opening range</p>
   </section>

   <section className="premarket-panel premarket-wide">
    <div className="panel-heading">
     <div>
      <span className="eyebrow">GLOBAL MARKETS</span>
      <h3>Overnight performance</h3>
     </div>
    </div>

    <div className="premarket-market-list">
     {markets.map(([flag,name,value])=>(
      <div className="premarket-market-row" key={name}>
       <span>{flag} {name}</span>
       <strong className={value.startsWith('-')?'negative':'positive'}>
        {value}
       </strong>
      </div>
     ))}
    </div>
    <div className="demo-note">
     UI preview · Live data not connected
    </div>
   </section>

   <section className="premarket-panel">
    <span className="eyebrow">GLOBAL TRANSMISSION</span>
    <h3>Risk indicators</h3>

    {indicators.map(([name,value])=>(
     <div className="premarket-market-row" key={name}>
      <span>{name}</span>
      <strong>{value}</strong>
     </div>
    ))}
   </section>

   <section className="premarket-panel">
    <span className="eyebrow">INSTITUTIONAL ACTIVITY</span>
    <h3>FII / DII</h3>

    <div className="premarket-flow-row">
     <span>FII Cash</span>
     <strong>—</strong>
    </div>
    <div className="premarket-flow-row">
     <span>DII Cash</span>
     <strong>—</strong>
    </div>
    <div className="premarket-flow-row">
     <span>FII F&amp;O</span>
     <strong>—</strong>
    </div>
    <div className="demo-note">
     Awaiting verified data
    </div>
   </section>

    <section className="premarket-panel premarket-wide premarket-news-intel">
  <LiveNewsFeed category="global" title="GLOBAL CUES" subtitle="Global developments influencing India" />
</section>

<section className="premarket-panel premarket-wide premarket-news-intel">
  <LiveNewsFeed category="domestic" title="DOMESTIC TRIGGERS" subtitle="India developments influencing today's market" />
</section>

   <section className="premarket-panel">
    <span className="eyebrow">SECTOR INTELLIGENCE</span>
    <h3>Sector outlook</h3>
    <div className="premarket-empty">
     Sector strength, relative performance and
     rotation analysis
    </div>
   </section>

   <section className="premarket-panel">
    <span className="eyebrow">EVENT RISK</span>
    <h3>Economic Calendar</h3>
    <div className="premarket-empty">
     Today's macro events, forecasts and risk windows
    </div>
   </section>

   <section className="premarket-panel">
    <span className="eyebrow">OVERNIGHT DEVELOPMENTS</span>
    <h3>Pre-Market News</h3>
    <div className="premarket-empty">
     Verified news and market-impact analysis
    </div>
   </section>

   <section className="premarket-ai-card">
    <span className="eyebrow">✦ PULSE INTELLIGENCE</span>
    <h3>Pre-Market Outlook</h3>
    <p>
     The analysis engine will synthesize global markets,
     institutional positioning, derivatives, macro events,
     volatility and market structure into a scenario-based
     outlook after verified data sources are connected.
    </p>
    <div className="demo-note">
     Analysis engine not connected
    </div>
   </section>

  </div>

  <div className="premarket-disclaimer">
   UI preview only · No live market data or predictions
   are currently generated in this workspace.
  </div>

 </div>;
     }

function HeatmapUI({ticks}){
 const [mode,setMode]=useState('Change %');
 const [universe,setUniverse]=useState('NIFTY 50');
 const [timeframe,setTimeframe]=useState('1D');
const [historicalChanges,setHistoricalChanges]=useState({});
const [historicalCandles,setHistoricalCandles]=useState({});
const [historyStatus,setHistoryStatus]=useState('');
 const [heatmapInstruments,setHeatmapInstruments]=useState([]);
 const [heatmapStatus,setHeatmapStatus]=useState('Loading instruments...');
 const [heatmapTokens,setHeatmapTokens]=useState([]);
 const [heatmapConstituents,setHeatmapConstituents]=useState([]);

 
 useEffect(()=>{
  let cancelled=false;

  async function loadHeatmapTokens(){
   try{
    let symbols=HEATMAP_UNIVERSES[universe]||[];

    if(!symbols.length){
     const indexIds={
      'NIFTY 100':'nifty-100',
      'NIFTY 500':'nifty-500',
      'NIFTY BANK':'nifty-bank'
     };

     const indexId=indexIds[universe];
     if(!indexId)throw new Error(`Unknown universe: ${universe}`);

     setHeatmapStatus(`Loading ${universe} constituents...`);

     const constituentResponse=await fetch(
      `https://api.dharun.dev/v1/indices/${indexId}`
     );

     if(!constituentResponse.ok){
      throw new Error(`Constituent API error: ${constituentResponse.status}`);
     }

     const constituentResult=await constituentResponse.json();
     const members=constituentResult?.data?.members||[];

     if(!members.length){
      throw new Error(`No constituents returned for ${universe}`);
     }

     symbols=members.map(member=>({
      symbol:String(member.symbol||'').toUpperCase(),
      name:member.company||member.symbol,
      sector:member.industry||'Other'
     })).filter(member=>member.symbol);

     if(cancelled)return;
     setHeatmapConstituents(symbols);
    }else{
     setHeatmapConstituents(symbols);
    }

    setHeatmapStatus('Resolving Angel One tokens...');

    const response=await fetch(
     `https://retail-bloomberg-2.onrender.com/api/v1/heatmap/instruments?symbols=${encodeURIComponent(symbols.map(s=>s.symbol).join(','))}`
    );

    if(!response.ok)throw new Error(`Resolver error ${response.status}`);

    const result=await response.json();

    if(cancelled)return;

    setHeatmapInstruments(result.instruments||[]);
    setHeatmapTokens((result.instruments||[]).map(x=>String(x.token)));

    setHeatmapStatus(
     `${result.resolved}/${result.requested} instruments resolved`
    );

    const tokens=(result.instruments||[]).map(x=>String(x.token));

    for(let i=0;i<tokens.length;i+=100){
     const subscribeResponse=await fetch(
      'https://retail-bloomberg-2.onrender.com/api/v1/market/subscribe',
      {
       method:'POST',
       headers:{'Content-Type':'application/json'},
       body:JSON.stringify({
        exchange:'NSE',
        tokens:tokens.slice(i,i+100),
        mode:3
       })
      }
     );

     if(!subscribeResponse.ok){
      throw new Error(`Subscription error ${subscribeResponse.status}`);
     }
    }

    if(!cancelled){
     setHeatmapStatus(
      `${result.resolved}/${result.requested} resolved · Live subscription requested`
     );
    }
   }catch(error){
    if(!cancelled){
     setHeatmapStatus('Heatmap feed error: '+error.message);
    }
   }
  }

  loadHeatmapTokens();

  return()=>{cancelled=true;};
 },[universe]);


 useEffect(()=>{
  if(!heatmapInstruments.length)return;

  let cancelled=false;

  async function loadHistoricalCandles(){
   setHistoryStatus('Loading one-year historical candles...');

   const allCandles={};
   const errors=[];
   let received=0;

   try{
    const symbols=heatmapInstruments.map(x=>x.symbol);

    for(let i=0;i<symbols.length;i+=20){
     const batch=symbols.slice(i,i+20);

     const url=
      `https://retail-bloomberg-2.onrender.com/api/v1/heatmap/candles?symbols=${encodeURIComponent(batch.join(','))}&interval=ONE_DAY&days=365`;

     const response=await fetch(url);

     if(!response.ok){
      throw new Error(`History API ${response.status}`);
     }

     const result=await response.json();

     (result.results||[]).forEach(item=>{
      received++;

      const candles=item.candles||[];

      if(item.error||!candles.length){
       errors.push(
        `${item.symbol}: ${item.error||'No candles returned'}`
       );
       return;
      }

      allCandles[item.symbol]=candles;
     });

     (result.missing||[]).forEach(symbol=>{
      errors.push(`${symbol}: Instrument not found`);
     });

     if(cancelled)return;

     setHistoryStatus(
      `Historical candles received: ${Object.keys(allCandles).length}/${heatmapInstruments.length} stocks`
     );
    }

    if(!cancelled){
     setHistoricalCandles(allCandles);

     const loaded=Object.keys(allCandles).length;
     const failed=heatmapInstruments.length-loaded;

     setHistoryStatus(
      `${loaded}/${heatmapInstruments.length} loaded · ${failed} failed · ${received} responses`+
      (errors.length
       ? ` · Details: ${errors.slice(0,3).join(' | ')}`
       : '')
     );
    }

   }catch(error){
    if(!cancelled){
     setHistoryStatus('History request failed: '+error.message);
    }
   }
  }

  loadHistoricalCandles();

  return()=>{
   cancelled=true;
  };

 },[heatmapInstruments]);


 useEffect(()=>{
  if(timeframe==='1D'||!Object.keys(historicalCandles).length){
   setHistoricalChanges({});
   return;
  }

  const lookbackDays=
   timeframe==='1W'?7:
   timeframe==='1M'?30:365;

  const cutoff=Date.now()/1000-lookbackDays*86400;

  const changes={};

  Object.entries(historicalCandles).forEach(([symbol,candles])=>{
   const ordered=[...candles].sort(
    (a,b)=>Number(a.time)-Number(b.time)
   );

   const last=ordered[ordered.length-1];

   const first=
    ordered.find(candle=>Number(candle.time)>=cutoff)
    ||ordered[0];

   const firstPrice=Number(first?.open);
   const lastPrice=Number(last?.close);

   if(firstPrice>0&&lastPrice>0){
    changes[symbol]=
     ((lastPrice-firstPrice)/firstPrice)*100;
   }
  });

  setHistoricalChanges(changes);

 },[timeframe,historicalCandles]);

 const liveStocks=heatmapInstruments.map(instrument=>{
  const token=String(instrument.token);
  const tick=ticks[token];

  const price=Number(tick?.price)||0;
  const raw=tick?.raw||{};
  const previousClose=Number(raw.closed_price)/100||0;

   const change=timeframe==='1D'
   ?(previousClose>0&&price>0
     ?((price-previousClose)/previousClose)*100
     :0)
   :(historicalChanges[instrument.symbol]??0); 

  const meta=(heatmapConstituents.length
   ?heatmapConstituents
   :(HEATMAP_UNIVERSES[universe]||[])
  ).find(item=>item.symbol===instrument.symbol);

  return {
   symbol:instrument.symbol||instrument.name||token,
   name:meta?.name||instrument.name||instrument.symbol||token,
   sector:meta?.sector||instrument.sector||'Other',
   token,
   price,
   previousClose,
   change,
   raw,
      live:Boolean(price),
   changeAvailable:timeframe==='1D'
    ?previousClose>0
    :Object.prototype.hasOwnProperty.call(
      historicalChanges,
      instrument.symbol
     )
  };
 });

 const sectors=Object.values(
  liveStocks.reduce((groups,stock)=>{
   const sector=stock.sector||'Other';

   if(!groups[sector]){
    groups[sector]={
     name:sector,
     stocks:[]
    };
   }

   groups[sector].stocks.push(stock);
   return groups;
  },{})
 );

 const allStocks=liveStocks;
  const validStocks=liveStocks.filter(stock=>stock.changeAvailable);

 const gainers=[...validStocks]
  .sort((a,b)=>b.change-a.change)
  .slice(0,5)
  .map(stock=>[stock.symbol,stock.change]);

 const losers=[...validStocks]
  .sort((a,b)=>a.change-b.change)
  .slice(0,5)
  .map(stock=>[stock.symbol,stock.change]);

 const color=value=>{
  if(value>=2)return '#075b3c';
  if(value>=1)return '#087348';
  if(value>0)return '#13563f';
  if(value===0)return '#263238';
  if(value<=-2)return '#7d2634';
  if(value<=-1)return '#742d39';
  return '#522e38';
 };

 const textColor=value=>value>=0?'#00d68b':'#ff6572';

 const panel={
  background:'#0d171d',
  border:'1px solid #20323a',
  borderRadius:12,
  padding:14
 };

 const button={
  background:'#111e25',
  border:'1px solid #20323a',
  borderRadius:8,
  color:'#cbd5db',
  padding:'8px 12px',
  cursor:'pointer'
 };

  const sectorBox=(sector)=>{
  const valid=sector.stocks.filter(
   stock=>stock.changeAvailable
  );

  const advances=valid.filter(stock=>stock.change>0).length;
  const declines=valid.filter(stock=>stock.change<0).length;
  const unchanged=valid.filter(stock=>stock.change===0).length;

  const sectorChange=valid.length
   ?valid.reduce((sum,stock)=>sum+stock.change,0)/valid.length
   :0;

  const positiveRatio=valid.length
   ?(advances/valid.length)*100
   :0;

  const sorted=[...sector.stocks].sort(
   (a,b)=>Math.abs(b.change)-Math.abs(a.change)
  );

  return <div key={sector.name} style={{
   background:sectorChange>=0?'#082c22':'#301820',
   border:'1px solid #20323a',
   borderRadius:12,
   padding:10,
   minWidth:0
  }}>

   <div style={{
    display:'flex',
    justifyContent:'space-between',
    alignItems:'center',
    gap:8
   }}>
    <strong style={{fontSize:13}}>
     {sector.name}
    </strong>

    <strong style={{
     color:textColor(sectorChange),
     fontSize:13
    }}>
     {valid.length
      ?`${sectorChange>0?'+':''}${sectorChange.toFixed(2)}%`
      :'--'}
    </strong>
   </div>

   <div style={{
    display:'flex',
    justifyContent:'space-between',
    marginTop:10,
    fontSize:11,
    gap:6
   }}>
    <span style={{color:'#00d68b'}}>
     ▲ {advances}
    </span>

    <span style={{color:'#ff6572'}}>
     ▼ {declines}
    </span>

    <span style={{color:'#91a2a9'}}>
     = {unchanged}
    </span>
   </div>

   <div style={{
 height:7,
 display:'flex',
 background:'#263238',
 borderRadius:5,
 overflow:'hidden',
 marginTop:8
}}>
 <div style={{
  width:`${valid.length?(advances/valid.length)*100:0}%`,
  height:'100%',
  background:'#00d68b'
 }}></div>

 <div style={{
  width:`${valid.length?(declines/valid.length)*100:0}%`,
  height:'100%',
  background:'#ff6572'
 }}></div>
</div>

   <div style={{
    fontSize:10,
    color:'#91a2a9',
    marginTop:5
   }}>
    {valid.length} stocks · {positiveRatio.toFixed(0)}% advancing
   </div>

   <div style={{
    display:'grid',
    gridTemplateColumns:'repeat(2,minmax(0,1fr))',
    gap:4,
    marginTop:10
   }}>
    {sorted.map(stock=>
     <div key={stock.symbol} style={{
      background:stock.changeAvailable
       ?color(stock.change)
       :'#263238',
      borderRadius:7,
      padding:'10px 8px',
      minHeight:65,
      display:'flex',
      flexDirection:'column',
      justifyContent:'space-between',
      overflow:'hidden'
     }}>

      <strong style={{
       fontSize:12,
       overflowWrap:'anywhere'
      }}>
       {stock.symbol}
      </strong>

      <strong style={{
       fontSize:15,
       color:textColor(stock.change)
      }}>
       {stock.changeAvailable
        ?`${stock.change>0?'+':''}${stock.change.toFixed(2)}%`
        :'--'}
      </strong>

     </div>
    )}
   </div>

  </div>;
 };
 const advancing = validStocks.filter(stock=>stock.change>0).length;
 const declining = validStocks.filter(stock=>stock.change<0).length;
 const unchanged = validStocks.filter(stock=>stock.change===0).length;

 const validSectors = sectors.map(sector=>{
  const stocks=sector.stocks.filter(stock=>stock.changeAvailable);

  return {
   name:sector.name,
   change:stocks.length
    ?stocks.reduce((sum,stock)=>sum+stock.change,0)/stocks.length
    :null
  };
 }).filter(sector=>sector.change!==null);

 const strongestSector=[...validSectors]
  .sort((a,b)=>b.change-a.change)[0];

 const weakestSector=[...validSectors]
  .sort((a,b)=>a.change-b.change)[0];

 const summaryCards=[
  ['MARKET',universe,`${validStocks.length} stocks with previous close`],
  ['BREADTH',`${advancing} / ${declining}`,`${unchanged} unchanged`],
  ['STRONGEST SECTOR',
   strongestSector?.name||'—',
   strongestSector
    ?`${strongestSector.change>0?'+':''}${strongestSector.change.toFixed(2)}%`
    :'Awaiting data'
  ],
  ['WEAKEST SECTOR',
   weakestSector?.name||'—',
   weakestSector
    ?`${weakestSector.change>0?'+':''}${weakestSector.change.toFixed(2)}%`
    :'Awaiting data'
  ]
 ];
 return <div style={{display:'grid',gap:14}}>
  <section style={panel}>
   <div style={{
    display:'flex',
    justifyContent:'space-between',
    alignItems:'center',
    flexWrap:'wrap',
    gap:12
   }}>
    <div>
     <span className="eyebrow">MARKET VISUALIZATION</span>
     <h2 style={{margin:'6px 0'}}>Heatmap</h2>
     <p style={{color:'#91a2a9',fontSize:12}}>
      Sector performance and constituent overview
     </p>
    </div>
    <span style={{
     padding:'7px 10px',
     borderRadius:8,
     background:'#332717',
     color:'#e6bb65',
     fontSize:11
    }}>DEMO DATA</span>
   </div>

   <div style={{
    display:'flex',
    gap:8,
    flexWrap:'wrap',
    marginTop:16
   }}>
    {['Market Heatmap','Sector Map','Volume Map','Relative Strength'].map(name=>
     <button key={name} style={button}>{name}</button>
    )}
   </div>
  </section>

    <div style={{
   display:'grid',
   gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',
   gap:10
  }}>
   {summaryCards.map(([label,value,sub])=>
    <div key={label} style={panel}>
     <div style={{fontSize:10,color:'#91a2a9',letterSpacing:1}}>
      {label}
     </div>
     <strong style={{display:'block',marginTop:8,fontSize:16}}>
      {value}
     </strong>
     <div style={{fontSize:11,color:'#91a2a9',marginTop:6}}>
      {sub}
     </div>
    </div>
   )}
  </div>
  <section style={panel}>
   <div style={{
    display:'flex',
    gap:8,
    flexWrap:'wrap',
    marginBottom:14
   }}>
   <select value={universe} onChange={e=>setUniverse(e.target.value)} style={button}>
 <option>NIFTY 50</option>
 <option>NIFTY 100</option>
 <option>NIFTY 500</option>
 <option>NIFTY BANK</option>
</select>

    <select value={mode} onChange={e=>setMode(e.target.value)} style={button}>
     <option>Change %</option>
     <option>Relative Strength</option>
     <option>Volume</option>
     <option>Market Cap</option>
    </select>

    {['1D','1W','1M','1Y'].map(tf=>
     <button key={tf} onClick={()=>setTimeframe(tf)}
      style={{
       ...button,
       background:timeframe===tf?'#075b3c':'#111e25',
       color:timeframe===tf?'#00d68b':'#cbd5db'
      }}>
      {tf}
     </button>
    )}
   </div>
   <div style={{
    ...panel,
    fontSize:12,
    color:'#91a2a9',
    marginBottom:10
   }}>
    <div>Feed status: {heatmapStatus}</div>
        <div style={{marginTop:6}}>
     Historical status: {timeframe==='1D'?'Live daily calculation':historyStatus}
    </div>
    <div style={{marginTop:6}}>
     Instruments resolved: {heatmapInstruments.length}
    </div>
    <div style={{marginTop:6}}>
     Live ticks received: {liveStocks.filter(stock=>stock.live).length}
    </div>
       <div style={{marginTop:6}}>
     Previous close available: {liveStocks.filter(stock=>stock.changeAvailable).length}
     <div style={{marginTop:6}}>
      Tick raw fields: {Object.keys(liveStocks.find(stock=>stock.live)?.raw||{}).join(', ')}
     </div>
     <div style={{marginTop:6}}>
      Closed price raw: {String(liveStocks.find(stock=>stock.live)?.raw?.closed_price)}
     </div>
    </div>
       </div>
   <div style={{
    display:'grid',
    gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',
    gap:8
   }}>
    {sectors.map(sector=>sectorBox(sector))}
   </div>

   <div style={{
    display:'flex',
    flexWrap:'wrap',
    gap:8,
    marginTop:14,
    fontSize:11,
    color:'#91a2a9'
   }}>
    <span>Green = Positive</span>
    <span>·</span>
    <span>Red = Negative</span>
    <span>·</span>
    <span>{universe}</span>
    <span>·</span>
    <span>{timeframe}</span>
    <span>·</span>
    <span>{mode}</span>
   </div>
  </section>

  <div style={{
   display:'grid',
   gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',
   gap:14
  }}>
   {[['TOP GAINERS',gainers],['TOP LOSERS',losers]].map(([title,list])=>
    <section key={title} style={panel}>
     <h3 style={{marginTop:0}}>{title}</h3>
     {list.map(stock=>
      <div key={stock[0]} style={{
       display:'flex',
       justifyContent:'space-between',
       padding:'10px 0',
       borderBottom:'1px solid #20323a'
      }}>
       <span>{stock[0]}</span>
       <strong style={{color:textColor(stock[1])}}>
        {stock[1]>0?'+':''}{stock[1].toFixed(2)}%
       </strong>
      </div>
     )}
    </section>
   )}
  </div>

  <div style={{
   padding:12,
   border:'1px solid #5b4525',
   background:'#251d12',
   borderRadius:10,
   color:'#d6b77c',
   fontSize:12
  }}>
   UI prototype only. Stock values and sector performance are illustrative.
   Live market data, market-cap sizing, volume analytics and stock interactions
   will be connected in subsequent steps.
  </div>
 </div>;
}

function App(){
 const [active,setActive]=useState('Dashboard');
 const [dark,setDark]=useState(true);
 const [chartFullscreen,setChartFullscreen]=useState(false);
  const pageContentRef=useRef(null);

 useEffect(()=>{
  const syncFullscreen=()=>setChartFullscreen(Boolean(document.fullscreenElement));
  document.addEventListener('fullscreenchange',syncFullscreen);
  return()=>document.removeEventListener('fullscreenchange',syncFullscreen);
 },[]);

 const toggleChartFullscreen=async()=>{
  const target=pageContentRef.current;
  if(!target)return;
  try{
   if(document.fullscreenElement){
    await document.exitFullscreen();
   }else if(target.requestFullscreen){
    await target.requestFullscreen();
   }else{
    setChartFullscreen(v=>!v);
   }
  }catch(error){
   console.error('Fullscreen toggle failed:',error);
   setChartFullscreen(v=>!v);
  }
 };
 const [search,setSearch]=useState('');
 const [feedStatus,setFeedStatus]=useState('Connecting...');
 const [ticks,setTicks]=useState({});
 const [selected,setSelected]=useState('NIFTY 50');
 const [dashboardLevels,setDashboardLevels] = useState({
  "NIFTY 50": {
    levels: [],
    manualLevels: []
  },
  "BANKNIFTY": {
    levels: [],
    manualLevels: []
  }
});
 
useEffect(() => {
  let cancelled = false;

  async function loadDailyLevels() {
    const instruments = ["NIFTY 50", "BANKNIFTY"];

    for (const instrument of instruments) {
      try {
        const url =
          `https://retail-bloomberg-2.onrender.com/api/v1/market/candles?symbol=${encodeURIComponent(instrument)}&interval=ONE_DAY&days=10`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`${instrument}: API ${response.status}`);
        }

        const result = await response.json();

        const candles = (result.candles || [])
          .map((c) => ({
            time: Number(c.time),
            open: Number(c.open),
            high: Number(c.high),
            low: Number(c.low),
            close: Number(c.close)
          }))
          .filter((c) =>
            Number.isFinite(c.time) &&
            Number.isFinite(c.open) &&
            Number.isFinite(c.high) &&
            Number.isFinite(c.low) &&
            Number.isFinite(c.close)
          )
          .sort((a, b) => a.time - b.time);

        if (!candles.length) {
          throw new Error("No daily candles received");
        }

        // Use the latest completed NSE session candle.
        const now = new Date();
        const indiaTime = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23"
        }).format(now);

        const [hour, minute] = indiaTime.split(":").map(Number);
        const marketClosed = hour > 15 || (hour === 15 && minute >= 30);

        const today = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata"
        }).format(now);

        const lastCandle = candles[candles.length - 1];

        const lastDate = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata"
        }).format(new Date(lastCandle.time * 1000));

        let completedCandles = candles;

        if (lastDate === today && !marketClosed) {
          completedCandles = candles.slice(0, -1);
        }

        const previousSession =
          completedCandles[completedCandles.length - 1];

        if (!previousSession) {
          throw new Error("Previous completed session not found");
        }

        const generated = generateDailyLevels(instrument, {
          open: previousSession.open,
          high: previousSession.high,
          low: previousSession.low,
          close: previousSession.close
        });

        if (cancelled) return;

        setDashboardLevels((old) => ({
          ...old,
          [instrument]: {
            ...old[instrument],
            levels: generated.levels
          }
        }));

        console.log(
          `${instrument} levels generated from previous session`,
          previousSession,
          generated.levels
        );

      } catch (error) {
        console.error("Daily levels error:", instrument, error);
      }
    }
  }

  loadDailyLevels();

  const refresh = setInterval(loadDailyLevels, 5 * 60 * 1000);

  return () => {
    cancelled = true;
    clearInterval(refresh);
  };
}, []);
 
 const [niftyTimeframe,setNiftyTimeframe]=useState('1m');
const [bankTimeframe,setBankTimeframe]=useState('1m');
 const [clock,setClock]=useState(new Date());
 const [sidebar,setSidebar]=useState(true);
 const [notifications,setNotifications]=useState(false);

 const WS_URL='wss://retail-bloomberg-2.onrender.com/ws/market';

 useEffect(()=>{
  const timer=setInterval(()=>setClock(new Date()),1000);
  return()=>clearInterval(timer);
 },[]);

 useEffect(()=>{
  let ws,retry,stopped=false;

  const connect=()=>{
   if(stopped)return;

   ws=new WebSocket(WS_URL);
   ws.onopen=()=>setFeedStatus('WebSocket connected');

   ws.onmessage=(event)=>{
    try{
     const msg=JSON.parse(event.data);

     if(msg.type==='status'){
      const status=msg.feed||{};
      setFeedStatus(status.message||(status.connected?'Angel One connected':'Feed disconnected'));
     }

     if(msg.type==='tick'&&msg.data){
      const tick=msg.data;
      const token=String(tick.token||tick.symbol||'').split(':').pop();
      const price=Number(tick.price);

      if(!Number.isFinite(price)||price<=0)return;
      setTicks(old=>({...old,[token]:{...tick,token,price}}));
     }
    }catch(e){
     console.error('Market message error',e);
    }
   };

   ws.onerror=()=>setFeedStatus('Connection error');

   ws.onclose=()=>{
    if(!stopped){
     setFeedStatus('Reconnecting...');
     retry=setTimeout(connect,4000);
    }
   };
  };

  connect();

  return()=>{
   stopped=true;
   clearTimeout(retry);
   if(ws)ws.close();
  };
 },[]);

 const nifty=ticks['99926000'];
 const banknifty=ticks['99926009'];
 const livePrice=selected==='BANKNIFTY'?banknifty:nifty;
 const liveTick=selected==='BANKNIFTY'?banknifty:nifty;
 const isConnected=feedStatus.toLowerCase().includes('connected');

 const indexCards=[
  {name:'NIFTY 50',token:'99926000',tick:nifty},
  {name:'BANKNIFTY',token:'99926009',tick:banknifty},
  {name:'SENSEX',token:'',tick:null},
  {name:'NIFTY IT',token:'',tick:null},
  {name:'INDIA VIX',token:'',tick:null}
 ];

 const filteredNews=newsData.filter(item=>
  item.title.toLowerCase().includes(search.toLowerCase())||
  item.tag.toLowerCase().includes(search.toLowerCase())
 );

 return <div className={`app-shell ${dark?'dark':'light'}`}>
  <aside className={`sidebar ${sidebar?'':'collapsed'}`}>
   <div className="brand">
    <div className="brand-mark"><Activity size={22}/></div>
    {sidebar&&<div><strong>PULSE</strong><span>TERMINAL</span></div>}
   </div>

   <div className="side-label">WORKSPACE</div>

   {NAV.map(([name,Icon])=>
    <button key={name} className={`nav-item ${active===name?'active':''}`} onClick={()=>setActive(name)}>
     <Icon size={17}/>{sidebar&&<span>{name}</span>}
    </button>
   )}

   <div className="side-label">TOOLS</div>

   {SIDE.map(([name,Icon])=>
    <button key={name} className={`nav-item ${active===name?'active':''}`} onClick={()=>setActive(name)}>
     <Icon size={17}/>{sidebar&&<span>{name}</span>}
    </button>
   )}

   <div className="sidebar-bottom">
    <div className="connection-indicator">
     <span className={isConnected?'dot live':'dot'}></span>
     {sidebar&&feedStatus}
    </div>
    {sidebar&&<small>Pulse Terminal · Market Intelligence</small>}
   </div>
  </aside>

  <main className="main-area">
   <header className="topbar">
    <div className="top-left">
     <button className="icon-button" onClick={()=>setSidebar(!sidebar)}><Menu size={18}/></button>
     <div className="breadcrumb">Workspace <ChevronRight size={13}/> <b>{active}</b></div>
    </div>

    <div className="top-right">
     <div className="market-clock">{clock.toLocaleTimeString('en-IN',{hour12:false})} <span>IST</span></div>

     <div className="search-box">
      <Search size={15}/>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search markets, news..."/>
     </div>

     <button className="icon-button" onClick={()=>setNotifications(!notifications)}><Bell size={17}/></button>
     <button className="icon-button" onClick={()=>setDark(!dark)}>{dark?<Sun size={17}/>:<Moon size={17}/>}</button>
     <div className="avatar">PT</div>
    </div>
   </header>

   <div className="market-strip">
    <div><span className="strip-label">MARKET STATUS</span><b className="market-status">LIVE FEED</b></div>
    <div><span className="strip-label">CONNECTION</span><b className={isConnected?'positive':'negative'}>{feedStatus}</b></div>
    <div><span className="strip-label">MARKET</span><b>NSE / BSE</b></div>
    <div><span className="strip-label">TIME</span><b>{clock.toLocaleTimeString('en-IN',{hour12:false})}</b></div>
   </div>
<section className="index-ticker">
 {indexCards.map(item=>{
  const price=item.tick?.price;
  return (
   <button
    key={item.name}
    className={`index-ticker-card ${selected===item.name?'selected':''}`}
    onClick={()=>{if(item.token)setSelected(item.name)}}
   >
    <span>{item.name}</span>
    <strong>{price?fmt(price):'—'}</strong>
    <small className={price?'positive':'muted'}>
     {price?'LIVE':'NO DATA'}
    </small>
   </button>
  );
 })}
</section>
   <div ref={pageContentRef} className={`page-content ${chartFullscreen ? "chart-workspace-fullscreen" : ""}`}>
    

    {active==='Dashboard'?<>
     

     

          <div className={`dashboard-grid ${chartFullscreen?'charts-expanded':''}`}>
  
<section className="panel chart-panel">
 <button
 className="chart-expand-button"
 onClick={toggleChartFullscreen}
 title={chartFullscreen?'Restore dashboard layout':'Expand charts'}
>
 {chartFullscreen?<Minimize2 size={18}/>:<Maximize2 size={18}/>}
 {chartFullscreen?'Restore layout':'Expand charts'}
</button>
<div style={{
  display:'grid',
  gridTemplateColumns:'repeat(2,minmax(0,1fr))',
  gap:12,
  marginTop:0
 }}>
  <div style={{minWidth:0}}>
   <div className="panel-heading">
    <div>
     <span className="eyebrow">NSE INDEX</span>
     <h2>NIFTY 50</h2>
    </div>
    <div className="chart-controls">
     {['1m','5m','15m','1D'].map(tf=>(
      <button key={tf} className={`timeframe ${niftyTimeframe===tf?'active':''}`} onClick={()=>setNiftyTimeframe(tf)}>{tf}</button>
     ))}
    </div>
   </div>
   <div className="chart-price">{nifty?fmt(nifty.price):'Waiting for live tick'}</div>
  
   <Chart
  liveTick={nifty}
  symbol="NIFTY 50"
  timeframe={niftyTimeframe}
  levels={dashboardLevels["NIFTY 50"].levels}
  manualLevels={dashboardLevels["NIFTY 50"].manualLevels}
/>
  </div>

  <div style={{minWidth:0}}>
   <div className="panel-heading">
    <div>
     <span className="eyebrow">NSE INDEX</span>
     <h2>BANKNIFTY</h2>
    </div>
    <div className="chart-controls">
     {['1m','5m','15m','1D'].map(tf=>(
      <button key={tf} className={`timeframe ${bankTimeframe===tf?'active':''}`} onClick={()=>setBankTimeframe(tf)}>{tf}</button>
     ))}
    </div>
   </div>
   <div className="chart-price">{banknifty?fmt(banknifty.price):'Waiting for live tick'}</div>
  
   <Chart
  liveTick={banknifty}
  symbol="BANKNIFTY"
  timeframe={bankTimeframe}
  levels={dashboardLevels["BANKNIFTY"].levels}
  manualLevels={dashboardLevels["BANKNIFTY"].manualLevels}
/>
  </div>
 </div>

 <div style={{marginTop:12,fontSize:11,color:'#91a2a9'}}>
  Source: Angel One WebSocket · Independent timeframes
 </div>
</section>


            <section className={`panel news-panel ${chartFullscreen?'news-hidden':''}`}>
       <div className="panel-heading">
        <div><span className="eyebrow">MARKET PULSE</span><h2>Latest headlines</h2></div>
        <button className="text-button" onClick={()=>setActive('News')}>View all <ChevronRight size={14}/></button>
       </div>

       <div className="news-list">
        {filteredNews.slice(0,5).map((item,i)=>
         <article className="news-item" key={i}>
          <div className="news-meta">
           <span>{item.tag}</span>
           <time>{item.time}</time>
           <b className={item.impact==='HIGH'?'impact-high':'impact-medium'}>{item.impact}</b>
          </div>
          <h3>{item.title}</h3>
          <p>{item.body}</p>
         </article>
        )}
       </div>
      </section>
     </div>

          <OptionChain ticks={ticks} />

     <div className="dashboard-grid lower-grid">
      <section className="panel">
       <div className="panel-heading">
        <div>
         <span className="eyebrow">GLOBAL MARKETS</span>
         <h2>World indices</h2>
        </div>
        <Globe size={18}/>
       </div>

       {global.map(row=>
        <div className="stock-row" key={row[1]}>
         <b>{row[0]} {row[1]}</b>
         <span>{row[2]}</span>
         <strong className="positive">{row[3]}</strong>
        </div>
       )}

       <div className="demo-note">Illustrative sample data</div>
      </section>
     </div>

   

    </>:active==='Premarket'?<PremarketUI/>:active==='Heatmap'?<HeatmapUI ticks={ticks}/>:active==='Strategy Studio'?<StrategyStudio/>:<section className="panel section-placeholder">
      <div className="placeholder-icon"><Activity size={28}/></div>
      <h2>{active}</h2>
      <p>This workspace section is being connected to verified market data.</p>
      <span className="feed-badge">Live integration in progress</span>
     </section>}

    <footer className="footer">
     <span>© 2026 PULSE TERMINAL</span>
     <span>Market intelligence workspace · Data availability depends on feed connection</span>
    </footer>
   </div>
  </main>
 </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
