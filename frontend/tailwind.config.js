export default {
  content:["./index.html","./src/**/*.{js,ts,jsx,tsx}"],
  theme:{extend:{
    colors:{
      primary:{DEFAULT:"#C8F26B",hover:"#B9E656",soft:"#EAF9C4"},
      ink:{DEFAULT:"#111111",soft:"#3A3A3A"},
      muted:"#7A7A7A",line:"#E6E6E6",
      surface:{DEFAULT:"#FFFFFF",alt:"#F6F6F6"},
      page:"#EFEFEF",star:"#F5B301",danger:"#E5484D"
    },
    borderRadius:{xl2:"32px",lg2:"24px",md2:"16px"},
    fontFamily:{sans:["Vazirmatn Variable","Vazirmatn","Manrope","system-ui","sans-serif"]},
    boxShadow:{float:"0 8px 30px rgba(0,0,0,.08)"},
    keyframes:{
      heroZoom:{"0%":{transform:"scale(1)"},"100%":{transform:"scale(1.05)"}},
      float:{"0%,100%":{transform:"translateY(0)"},"50%":{transform:"translateY(-14px)"}},
      floatSlow:{"0%,100%":{transform:"translate(0,0) rotate(0deg)"},"50%":{transform:"translate(10px,-18px) rotate(8deg)"}},
      blob:{"0%,100%":{borderRadius:"42% 58% 63% 37% / 45% 40% 60% 55%"},"50%":{borderRadius:"58% 42% 40% 60% / 55% 60% 40% 45%"}},
      marquee:{from:{transform:"translateX(0)"},to:{transform:"translateX(-50%)"}},
      spinSlow:{to:{transform:"rotate(360deg)"}},
      pop:{"0%":{transform:"scale(1)"},"40%":{transform:"scale(1.4)"},"100%":{transform:"scale(1)"}},
      pillIn:{from:{opacity:"0",transform:"translateY(-10px) scale(.96)"},to:{opacity:"1",transform:"none"}}
    },
    animation:{float:"float 6s ease-in-out infinite",floatSlow:"floatSlow 11s ease-in-out infinite",blob:"blob 12s ease-in-out infinite",marquee:"marquee 38s linear infinite",spinSlow:"spinSlow 40s linear infinite",pop:"pop .38s ease-out",pillIn:"pillIn .35s ease-out both"}
  }},
  plugins:[]
};
