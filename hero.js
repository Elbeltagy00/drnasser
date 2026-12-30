// مجسم الكبد: نقط متاخدة من رسمة الروشتة، بتتجمع وتنبض وتلف مع إيد الزائر
(function(){
    var stage = document.getElementById('stage');
    var canvas = document.getElementById('liver3d');
    if(!stage || !canvas || !window.LIVER_POINTS) return;

    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ===== فك النقط: 10 بايت لكل نقطة =====
    var bin = atob(window.LIVER_POINTS);
    var bytes = new Uint8Array(bin.length);
    for(var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var view = new DataView(bytes.buffer);
    var n = bytes.length / 10;
    var col = new Float32Array(n * 3), ves = new Float32Array(n);
    var card = document.getElementById('card-liver');
    var light = true;

    // الألوان من متغيرات الصفحة، عشان تتغير مع الزرار
    function paint(){
        var css = getComputedStyle(document.documentElement);
        function tone(name){
            var h = css.getPropertyValue(name).trim();
            return [1, 3, 5].map(function(k){ return parseInt(h.substr(k, 2), 16); });
        }
        var skin = tone('--p-skin'), edge = tone('--p-edge'), detail = tone('--p-detail'), vessel = tone('--p-vessel'), core = tone('--p-core');
        light = css.getPropertyValue('--p-blend').trim() === 'normal';
        var g = card && card.getContext('2d');
        if(g){
            g.clearRect(0, 0, card.width, card.height);
            g.globalCompositeOperation = light ? 'source-over' : 'lighter';
        }
        for(var q = 0; q < n; q++){
            var o = q * 10, red = bytes[o + 6], s = bytes[o + 9] / 255, rgb;
            ves[q] = red === 255 ? 1 : 0;
            if(red === 255){
                var heat = Math.max(0, Math.min(1, (bytes[o + 7] - 104) / 110));
                rgb = vessel.map(function(v, k){ return v + (core[k] - v) * heat; });
            }else rgb = red < 80 ? skin : red === 108 ? edge : detail;
            for(var k = 0; k < 3; k++) col[q * 3 + k] = rgb[k] / 255;
            if(g){
                var d = (light ? 2.2 : 1.6) + s * 2 + (light ? ves[q] * 1.4 : 0);
                g.fillStyle = 'rgba(' + rgb.map(Math.round).join(',') + ',' + Math.min(1, (light ? .55 : .3) + s * .55 + ves[q] * .2) + ')';
                g.fillRect(340 + view.getInt16(o, true) / 20000 * 330, 310 - view.getInt16(o + 2, true) / 20000 * 330, d, d);
            }
        }
    }
    paint();

    import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js').then(function(THREE){
        var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
        var ratio = Math.min(window.devicePixelRatio || 1, 1.75);
        renderer.setPixelRatio(ratio);

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(32, 1, .1, 50);

        var pos = new Float32Array(n * 3), from = new Float32Array(n * 3);
        var size = new Float32Array(n), seed = new Float32Array(n);
        for(var p = 0; p < n; p++){
            var o = p * 10;
            for(var a = 0; a < 3; a++) pos[p * 3 + a] = view.getInt16(o + a * 2, true) / 20000;
            size[p] = bytes[o + 9] / 255;
            seed[p] = Math.random();
            var r = 2.2 + Math.random() * 2.2, t = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1;
            from[p * 3] = r * Math.sqrt(1 - u * u) * Math.cos(t);
            from[p * 3 + 1] = r * u;
            from[p * 3 + 2] = r * Math.sqrt(1 - u * u) * Math.sin(t);
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
        geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
        geo.setAttribute('aVessel', new THREE.BufferAttribute(ves, 1));

        var uniforms = { uTime: { value: 0 }, uIn: { value: still ? 1 : 0 }, uScale: { value: 1 }, uLight: { value: light ? 1 : 0 } };
        var mat = new THREE.ShaderMaterial({
            uniforms: uniforms,
            transparent: true,
            depthWrite: false,
            blending: light ? THREE.NormalBlending : THREE.AdditiveBlending,
            vertexShader: [
                'attribute vec3 aFrom; attribute vec3 aColor; attribute float aSize; attribute float aSeed; attribute float aVessel;',
                'uniform float uTime, uIn, uScale, uLight;',
                'varying vec3 vColor; varying float vAlpha;',
                'void main(){',
                '  float k = clamp(uIn * 1.55 - aSeed * .55, 0.0, 1.0);',
                '  k = 1.0 - pow(1.0 - k, 4.0);',
                '  vec3 p = mix(aFrom, position, k);',
                '  p *= 1.0 + .014 * sin(uTime * 1.5);',
                '  p += .006 * vec3(sin(uTime * 1.3 + aSeed * 40.0), cos(uTime * 1.1 + aSeed * 70.0), sin(uTime * .9 + aSeed * 25.0));',
                '  float d = length(position.xy - vec2(-.1, .02));',
                '  float wave = smoothstep(.13, 0.0, abs(d - fract(uTime * .24) * 1.9)) * k;',
                '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
                '  gl_Position = projectionMatrix * mv;',
                '  gl_PointSize = (1.7 + aSize * 3.0 + wave * 1.6 + uLight * (.7 + aVessel * 1.5)) * uScale / -mv.z;',
                '  vColor = aColor + wave * .22;',
                '  vAlpha = min(1.0, mix(.34, .66, uLight) + aSize * .5 + wave * .24 + uLight * aVessel * .25) * (.25 + .75 * k);',
                '}'
            ].join('\n'),
            fragmentShader: [
                'varying vec3 vColor; varying float vAlpha;',
                'void main(){',
                '  float d = length(gl_PointCoord - .5);',
                '  float a = smoothstep(.5, .08, d) * vAlpha;',
                '  if(a < .01) discard;',
                '  gl_FragColor = vec4(vColor, a);',
                '}'
            ].join('\n')
        });
        var organ = new THREE.Points(geo, mat);
        scene.add(organ);

        function resize(){
            var w = stage.clientWidth, h = stage.clientHeight;
            if(!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            var half = Math.tan(camera.fov * Math.PI / 360);
            // المسافة اللي تخلي الكبد كله باين عرضاً وطولاً
            camera.position.z = Math.max(1.14 / (half * camera.aspect), 1.02 / half);
            camera.updateProjectionMatrix();
            uniforms.uScale.value = h * ratio / 260 * (camera.position.z / 3.6);
            draw();
        }

        var aimX = 0, aimY = 0, curX = 0, curY = 0, dragX = 0, lastX = null;
        window.addEventListener('pointermove', function(e){
            if(e.pointerType === 'mouse'){
                aimX = e.clientX / window.innerWidth - .5;
                aimY = e.clientY / window.innerHeight - .5;
            }
        }, { passive: true });
        stage.addEventListener('pointerdown', function(e){ lastX = e.clientX; });
        window.addEventListener('pointerup', function(){ lastX = null; });
        window.addEventListener('pointercancel', function(){ lastX = null; });
        stage.addEventListener('pointermove', function(e){
            if(lastX === null) return;
            dragX += (e.clientX - lastX) * .008;
            lastX = e.clientX;
        }, { passive: true });

        function draw(){ renderer.render(scene, camera); }

        var born = 0, clock = new THREE.Clock(), running = false, seen = true, raf = 0, time = 0;
        function frame(){
            var dt = Math.min(clock.getDelta(), .05);
            time += dt;
            uniforms.uTime.value = time;
            born = born || performance.now();
            uniforms.uIn.value = Math.min(1, (performance.now() - born) / 2400);
            curX += (aimX - curX) * .05;
            curY += (aimY - curY) * .05;
            var scroll = Math.min(1, window.scrollY / window.innerHeight);
            organ.rotation.y = Math.sin(time * .32) * .42 + curX * .7 + dragX + scroll * 1.2;
            organ.rotation.x = curY * .3 + scroll * .25;
            draw();
            raf = requestAnimationFrame(frame);
        }
        function sync(){
            var want = seen && !document.hidden && !still;
            if(want && !running){ running = true; clock.getDelta(); raf = requestAnimationFrame(frame); }
            else if(!want && running){ running = false; cancelAnimationFrame(raf); }
        }
        new IntersectionObserver(function(es){ seen = es[0].isIntersecting; sync(); }).observe(stage);
        document.addEventListener('visibilitychange', sync);
        new ResizeObserver(resize).observe(stage);

        document.addEventListener('themechange', function(){
            paint();
            geo.attributes.aColor.needsUpdate = true;
            uniforms.uLight.value = light ? 1 : 0;
            mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
            mat.needsUpdate = true;
            draw();
        });

        resize();
        stage.classList.add('live');
        sync();
    }).catch(function(){ /* من غير WebGL أو من غير نت: الصورة الثابتة تفضل */ });
})();
