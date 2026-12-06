import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');

const pieces = [
  {
    slug: 'lib-three', title: 'Three.js rotating cube', description: 'A rotating cube rendered with Three.js.',
    html: '<div id="three-stage" style="width:100vw;height:100vh"></div><script src="https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.min.js"></script>',
    css: 'body{overflow:hidden;background:#101827}',
    js: `const stage=document.getElementById('three-stage');const scene=new THREE.Scene();scene.background=new THREE.Color('#101827');const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,100);camera.position.z=4;const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);stage.appendChild(renderer.domElement);const cube=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,1.5),new THREE.MeshNormalMaterial());scene.add(cube);function frame(){cube.rotation.x+=.009;cube.rotation.y+=.014;renderer.render(scene,camera);requestAnimationFrame(frame)}frame();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)})`,
  },
  {
    slug: 'lib-aframe', title: 'A-Frame blue box', description: 'A simple A-Frame scene with one box.',
    html: '<script src="https://cdn.jsdelivr.net/npm/aframe@1.7.1/dist/aframe-v1.7.1.min.js"></script><a-scene embedded style="width:100vw;height:100vh"><a-box position="0 1.2 -3" rotation="0 35 0" color="#4CC3D9" animation="property: rotation; to: 0 395 0; loop: true; dur: 5000"></a-box><a-sky color="#182238"></a-sky></a-scene>',
    css: 'body{overflow:hidden;background:#182238}',
    js: '',
  },
  {
    slug: 'lib-svg', title: 'Animated SVG flower', description: 'An inline SVG whose JavaScript changes its color.',
    html: '<svg viewBox="0 0 240 180" role="img" aria-label="Animated flower" style="width:100%;height:100vh;background:#101827"><g id="flower" transform="translate(120 90)"><circle r="27" fill="#ffd166"/><g fill="#ef476f"><ellipse cy="-44" rx="18" ry="32"/><ellipse cy="44" rx="18" ry="32"/><ellipse cx="-44" rx="32" ry="18"/><ellipse cx="44" rx="32" ry="18"/></g><circle r="13" fill="#ffd166"/></g></svg>',
    css: 'body{margin:0}',
    js: `const petals=document.querySelectorAll('#flower ellipse');let hue=0;setInterval(()=>{hue=(hue+28)%360;petals.forEach(p=>p.setAttribute('fill','hsl('+hue+' 82% 62%)'))},500)`,
  },
  {
    slug: 'lib-p5', title: 'p5.js bouncing dots', description: 'A p5.js sketch with moving circles.',
    html: '<div id="p5-holder"></div><script src="https://cdn.jsdelivr.net/npm/p5@1.11.11/lib/p5.min.js"></script>',
    css: 'html,body{overflow:hidden;background:#101827}canvas{display:block}',
    js: `new p5(p=>{let x=40,y=60,vx=2.4,vy=1.8;p.setup=()=>{p.createCanvas(p.windowWidth,p.windowHeight);p.noStroke()};p.draw=()=>{p.background('#101827');x+=vx;y+=vy;if(x<18||x>p.width-18)vx*=-1;if(y<18||y>p.height-18)vy*=-1;p.fill('#55d6be');p.circle(x,y,36);p.fill('#ffd166');p.circle(p.width-x,p.height-y,22)};p.windowResized=()=>p.resizeCanvas(p.windowWidth,p.windowHeight)},document.getElementById('p5-holder'))`,
  },
  {
    slug: 'lib-c2', title: 'c2.js bouncing circles', description: 'A c2.js canvas Renderer drawing moving circles.',
    html: '<canvas id="c2"></canvas><script src="https://cdn.jsdelivr.net/npm/c2.js@1.0.10/dist/c2.js"></script>',
    css: 'body{overflow:hidden;background:#101827}canvas{display:block;width:100vw;height:100vh}',
    js: `const renderer=new c2.Renderer(document.getElementById('c2'));renderer.size(innerWidth,innerHeight);renderer.background('#101827');const dots=[{x:80,y:80,vx:2,vy:1.5,r:28,color:'#55d6be'},{x:190,y:140,vx:-1.5,vy:2,r:18,color:'#ffd166'}];renderer.draw(()=>{renderer.clear();for(const d of dots){d.x+=d.vx;d.y+=d.vy;if(d.x<d.r||d.x>renderer.width-d.r)d.vx*=-1;if(d.y<d.r||d.y>renderer.height-d.r)d.vy*=-1;renderer.stroke(false);renderer.fill(d.color);renderer.circle(d.x,d.y,d.r)}});addEventListener('resize',()=>renderer.size(innerWidth,innerHeight))`,
  },
];

const pool = new Pool({ connectionString: databaseUrl });
try {
  const db = await pool.query<{ name: string }>('SELECT current_database() AS name');
  if (db.rows[0]?.name !== 'augmentrart_scratch') {
    throw new Error(`Refusing to seed non-scratch database: ${db.rows[0]?.name}`);
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const artist = await client.query<{ id: number }>(
      `INSERT INTO artists (slug,name,bio) VALUES ('library-proof','Library Proof','Disposable library rendering proof')
       ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
    );
    for (const piece of pieces) {
      const saved = await client.query<{ id: number }>(
        `INSERT INTO pieces (slug,artist_id,title,description,status) VALUES ($1,$2,$3,$4,'active')
         ON CONFLICT (slug) DO UPDATE SET artist_id=EXCLUDED.artist_id,title=EXCLUDED.title,description=EXCLUDED.description,status='active',updated_at=NOW()
         RETURNING id`,
        [piece.slug, artist.rows[0]!.id, piece.title, piece.description],
      );
      const version = await client.query<{ id: number }>(
        `INSERT INTO piece_versions (piece_id,version_number,html_code,css_code,generated_code)
         VALUES ($1,COALESCE((SELECT MAX(version_number)+1 FROM piece_versions WHERE piece_id=$1),1),$2,$3,$4) RETURNING id`,
        [saved.rows[0]!.id, piece.html, piece.css, piece.js],
      );
      await client.query('UPDATE pieces SET current_version_id=$1,updated_at=NOW() WHERE id=$2', [version.rows[0]!.id, saved.rows[0]!.id]);
    }
    await client.query('COMMIT');
    console.log(`Seeded ${pieces.length} library proof pieces into augmentrart_scratch.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
