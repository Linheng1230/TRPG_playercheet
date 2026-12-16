export const INVITE_QR_SIZE=37;
const DATA_CODEWORDS=108;
const ECC_CODEWORDS=26;

function gfMultiply(x:number,y:number){
  let z=0;
  for(let i=0;i<8;i++){
    if(y&1)z^=x;
    y>>>=1;
    const high=x&0x80;
    x=(x<<1)&0xff;
    if(high)x^=0x1d;
  }
  return z;
}
function rsGenerator(degree:number){
  let gen=[1],root=1;
  for(let n=0;n<degree;n++){
    const next=new Array(gen.length+1).fill(0) as number[];
    for(let i=0;i<gen.length;i++){
      next[i]^=gen[i];
      next[i+1]^=gfMultiply(gen[i],root);
    }
    gen=next;
    root=gfMultiply(root,2);
  }
  return gen;
}
function rsRemainder(data:number[],degree:number){
  const gen=rsGenerator(degree),rem=new Array(degree).fill(0) as number[];
  for(const byte of data){
    const factor=byte^rem[0];
    for(let i=0;i<degree-1;i++)rem[i]=rem[i+1];
    rem[degree-1]=0;
    for(let i=0;i<degree;i++)rem[i]^=gfMultiply(gen[i+1],factor);
  }
  return rem;
}
function appendBits(out:number[],value:number,length:number){
  for(let i=length-1;i>=0;i--)out.push((value>>>i)&1);
}

/**
 * Local-only QR encoder for campaign invite links.
 * Fixed QR Version 5 / ECC L / mask 0: enough for the canonical invite URL,
 * deterministic for tests, and no invite value is sent to a third-party service.
 */
export function makeInviteQrMatrix(value:string){
  const bytes=[...new TextEncoder().encode(value)];
  // Version 5-L has 108 data codewords. Byte mode overhead is 12 bits.
  if(bytes.length>106)throw new Error("INVITE_QR_VALUE_TOO_LONG");

  const bits:number[]=[];
  appendBits(bits,0b0100,4);
  appendBits(bits,bytes.length,8);
  for(const byte of bytes)appendBits(bits,byte,8);
  const capacity=DATA_CODEWORDS*8;
  for(let i=0;i<Math.min(4,capacity-bits.length);i++)bits.push(0);
  while(bits.length%8)bits.push(0);

  const data:number[]=[];
  for(let i=0;i<bits.length;i+=8){
    let byte=0;
    for(let j=0;j<8;j++)byte=(byte<<1)|(bits[i+j]??0);
    data.push(byte);
  }
  let pad=0xec;
  while(data.length<DATA_CODEWORDS){
    data.push(pad);
    pad=pad===0xec?0x11:0xec;
  }
  const ecc=rsRemainder(data,ECC_CODEWORDS);
  const stream:number[]=[];
  for(const byte of [...data,...ecc])appendBits(stream,byte,8);

  const size=INVITE_QR_SIZE;
  const modules=Array.from({length:size},()=>new Array<boolean|null>(size).fill(null));
  const reserved=Array.from({length:size},()=>new Array<boolean>(size).fill(false));
  const setFunction=(x:number,y:number,dark:boolean)=>{
    if(x<0||y<0||x>=size||y>=size)return;
    modules[y][x]=dark;
    reserved[y][x]=true;
  };
  const finder=(cx:number,cy:number)=>{
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const dist=Math.max(Math.abs(dx),Math.abs(dy));
      setFunction(cx+dx,cy+dy,dist!==2&&dist!==4);
    }
  };
  finder(3,3);finder(size-4,3);finder(3,size-4);

  for(let i=8;i<size-8;i++){
    if(!reserved[6][i])setFunction(i,6,i%2===0);
    if(!reserved[i][6])setFunction(6,i,i%2===0);
  }
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const dist=Math.max(Math.abs(dx),Math.abs(dy));
    setFunction(30+dx,30+dy,dist!==1);
  }

  const formatData=1<<3; // ECC L = 01, mask = 000
  let remainder=formatData<<10;
  for(let i=14;i>=10;i--)if((remainder>>>i)&1)remainder^=0x537<<(i-10);
  const format=((formatData<<10)|remainder)^0x5412;
  const formatBit=(i:number)=>((format>>>i)&1)!==0;
  for(let i=0;i<6;i++)setFunction(8,i,formatBit(i));
  setFunction(8,7,formatBit(6));setFunction(8,8,formatBit(7));setFunction(7,8,formatBit(8));
  for(let i=9;i<15;i++)setFunction(14-i,8,formatBit(i));
  for(let i=0;i<8;i++)setFunction(size-1-i,8,formatBit(i));
  for(let i=8;i<15;i++)setFunction(8,size-15+i,formatBit(i));
  setFunction(8,size-8,true);

  let bitIndex=0,upward=true;
  for(let right=size-1;right>=1;right-=2){
    if(right===6)right--;
    for(let vert=0;vert<size;vert++){
      const y=upward?size-1-vert:vert;
      for(let offset=0;offset<2;offset++){
        const x=right-offset;
        if(reserved[y][x])continue;
        let dark=stream[bitIndex++]??0;
        if((x+y)%2===0)dark^=1;
        modules[y][x]=Boolean(dark);
      }
    }
    upward=!upward;
  }
  return modules.map(row=>row.map(Boolean));
}
