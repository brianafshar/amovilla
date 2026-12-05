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
    keyframes:{heroZoom:{"0%":{transform:"scale(1)"},"100%":{transform:"scale(1.05)"}}}
  }},
  plugins:[]
};
