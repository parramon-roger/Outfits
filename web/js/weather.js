import {t} from './i18n.js';
// Providers return ONE shape: {now:{t,feels,code,wind}, hours:[{time,t,feels,pop,code}]} (next 12 h, WMO codes).
const J=u=>fetch(u).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()});
export const providers={
  'open-meteo':{async forecast(lat,lon){
    const d=await J(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code&forecast_hours=12&timezone=auto`);
    const h=d.hourly;
    return{now:{t:d.current.temperature_2m,feels:d.current.apparent_temperature,code:d.current.weather_code,wind:d.current.wind_speed_10m},
      hours:h.time.map((time,i)=>({time,t:h.temperature_2m[i],feels:h.apparent_temperature[i],pop:h.precipitation_probability[i]??0,code:h.weather_code[i]}))}}}
};
export const getForecast=(p,id='open-meteo')=>providers[id].forecast(p.lat,p.lon);
export const geocode=async q=>(await J(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5`)).results||[];
export const locate=()=>new Promise((res,rej)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>res({name:'Here',lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2)}),rej,{timeout:8000}):rej(new Error('no geolocation')));
export const describe=c=>t(c===0?'w.clear':c<=3?'w.cloudy':c<=48?'w.fog':c<=57?'w.drizzle':c<=67?'w.rain':c<=77?'w.snow':c<=82?'w.showers':c<=86?'w.snow':'w.storm');
