// Project unit cubes through a camera looking at the center of the bounding box.
// Pitch stays fixed between the two views. Yaw turns the model about its vertical
// axis, roll turns the picture. Reflection changes handedness only on Mirror trials.
const rad=Math.PI/180;
export function project({shape,yaw,pitch,angle,axis,flip,roll=0,itemSign=1},right){
  const mirror=itemSign*(right&&flip?-1:1);
  const a=(yaw+(right&&axis==='depth'?angle:0))*rad;
  const b=pitch*rad,c=(roll+(right&&axis==='plane'?angle:0))*rad;
  const cx=Math.cos(a),sx=Math.sin(a),cy=Math.cos(b),sy=Math.sin(b),cz=Math.cos(c),sz=Math.sin(c);
  const center=[0,1,2].map(k=>{
    const coords=shape.map(p=>p[k]);
    return (Math.min(...coords)+Math.max(...coords))/2;
  });
  const normal=[sx*cy,sy,cx*cy];
  function camera(p){
    const x=p[0]-center[0],y=p[1]-center[1],z=p[2]-center[2];
    const u=mirror*(cx*x-sx*z),back=sx*x+cx*z;
    const v=sy*back-cy*y,depth=cy*back+sy*y;
    const scale=32/(32-depth);
    return [(cz*u-sz*v)*scale,(sz*u+cz*v)*scale,depth];
  }
  // Along each face normal the camera is outside the full model.
  const visible=normal.map((v,k)=>({k,sign:Math.sign(v),light:Math.abs(v)}));
  return shape.map((p,i)=>{
    const [x,y,z]=camera(p);
    const faces=[];
    for(const {k,sign,light} of visible){
      const point=p.slice();
      point[k]+=sign;
      if(shape.some(q=>q.every((v,j)=>point[j]===v)))continue;
      point[k]=p[k]+sign/2;
      const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
        point[(k+1)%3]=p[(k+1)%3]+u/2;
        point[(k+2)%3]=p[(k+2)%3]+v/2;
        return camera(point).slice(0,2);
      });
      faces.push({light,points});
    }
    return {i,x,y,z,faces};
  }).sort((a,b)=>a.z-b.z);
}

function view(item,right){
  const cubes=project(item,right);
  const points=cubes.flatMap(c=>c.faces.flatMap(f=>f.points));
  const [x,y]=[0,1].map(k=>{
    const coords=points.map(p=>p[k]);
    const lo=Math.min(...coords),hi=Math.max(...coords);
    return {mid:(lo+hi)/2,size:hi-lo};
  });
  return {cubes,x:x.mid,y:y.mid,size:Math.max(x.size,y.size)};
}

export function cubePair(item){
  const views=[view(item,false),view(item,true)];
  const size=Math.max(...views.map(v=>v.size))*1.1;
  // Identical scale and camera-relative shading on both sides. No colour cue.
  return views.map(({cubes,x,y})=>{
    const polygons=cubes.map(({faces})=>faces.map(({points,light})=>{
      const shade=Math.round(147+115*light);
      const coords=points.map(([a,b])=>[a.toFixed(4),b.toFixed(4)].join(',')).join(' ');
      return `<polygon points="${coords}" fill="rgb(${shade},${shade-2},${shade-8})"/>`;
    }).join('')).join('');
    return `<svg viewBox="${x-size/2} ${y-size/2} ${size} ${size}" aria-hidden="true" stroke="#1c1c19" stroke-width="${size*.006}" stroke-linejoin="round">${polygons}</svg>`;
  }).join('');
}

// Choose which lattice axis is up without changing the object's handedness.
export function orient(shape,up){
  const sign=up<3?1:-1;
  return shape.map(p=>[p[up%3]*sign,p[(up+1)%3]*sign,p[(up+2)%3]]);
}
