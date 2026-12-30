// لوحة تحكم موقع العيادة
(function(){
    'use strict';
    // اللوحة ما تتفتحش جوه موقع تاني (خداع الضغط)
    if(window.top !== window.self){ document.documentElement.textContent = ''; return; }
    var SB = 'https://evuokfdiclptvedkckuu.supabase.co';
    var KEY = 'sb_publishable_Kb89knORciLkHAquxd8sqg_wwEFsfoe';
    var SESSION = 'dn_admin';
    var PHOTOS = SB + '/storage/v1/object/public/site/';
    var DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    var TITLES = { reviews:'التقييمات', hours:'المواعيد والإعلان', contact:'بيانات التواصل', texts:'النصوص والصور' };

    // نفس اللي مكتوب في الصفحة، عشان أول مرة تلاقي البيانات جاهزة للتعديل
    var DEFAULTS = {
        reviews:{ rating:'5.0', count:9, items:[
            { text:'دكتور محترم وشاطر جدا', name:'زياد', source:'على جوجل', stars:5, on:true },
            { text:'احسن دكتور باطنة', name:'مروة', source:'على جوجل', stars:5, on:true },
            { text:'دكتور ممتاز عن تجربه', name:'مهند', source:'على جوجل', stars:5, on:true },
            { text:'ممتاز و بيتقي ربنا في شغله', name:'أحمد', source:'على جوجل', stars:5, on:true },
            { text:'دكتور ممتاز جدا', name:'محمود', source:'على جوجل', stars:5, on:true } ] },
        hours:{ from:'17:00', to:'22:00', closed:[5] },
        notice:{ on:false, text:'' },
        contact:{ mobile:'01270677710', landline:'0402219799', address:'المحلة الكبرى - أبو شاهين - شارع مستشفى الرواد - بجوار معمل نبضة', map:'https://maps.app.goo.gl/Ug9wx2EMHAGFcmYN9' },
        texts:{ spec:'استشاري الباطنة والسكر والكبد', memb:'عضو الجمعية الكندية للسكر',
            about:'د. ناصر عبد المعطي النادي البلتاجي، استشاري الأمراض الباطنة والسكر والكبد، وعضو الجمعية الكندية للسكر.',
            specialties:[ { title:'الكبد', desc:'تشخيص ومتابعة أمراض الكبد.' }, { title:'السكر', desc:'متابعة مرض السكر وضبط العلاج.' }, { title:'الباطنة', desc:'كشف وعلاج أمراض الباطنة.' } ] },
        photos:{ doctor:'', gallery:[] }
    };

    var $ = function(id){ return document.getElementById(id); };
    var session = null, saved = {}, draft = {}, booking = null, tab = 'reviews', dirty = false, busy = false;

    /* ---------- أدوات ---------- */
    function h(tag, attrs){
        var el = document.createElement(tag);
        for(var k in attrs || {}){
            if(k === 'on') for(var ev in attrs.on) el.addEventListener(ev, attrs.on[ev]);
            else if(k === 'text') el.textContent = attrs.text;
            else if(k === 'value') el.value = attrs.value;
            else el.setAttribute(k, attrs[k]);
        }
        for(var i = 2; i < arguments.length; i++){
            var c = arguments[i];
            if(c === null || c === undefined || c === false) continue;
            (Array.isArray(c) ? c : [c]).forEach(function(x){ el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
        }
        return el;
    }
    var uid = 0;
    function field(label, control, hint){
        control.id = control.id || 'f' + (++uid);
        return h('div', {}, h('label', { class:'f', for:control.id, text:label }), control, hint ? h('p', { class:'hint', text:hint }) : null);
    }
    function input(value, set, attrs){
        var a = attrs || {};
        var el = h(a.area ? 'textarea' : 'input', { type:a.type || 'text', maxlength:a.max || 300 });
        if(a.area) el.removeAttribute('type');
        if(a.class) el.className = a.class;
        el.value = value === undefined || value === null ? '' : value;
        el.addEventListener('input', function(){ set(el.value); touch(); });
        return el;
    }
    function select(options, value, set){
        var el = h('select', {}, options.map(function(o){ return h('option', { value:o[0], text:o[1] }); }));
        el.value = value;
        el.addEventListener('change', function(){ set(el.value); touch(); });
        return el;
    }
    function toggle(on, label, set){
        var b = h('button', { type:'button', class:'sw', role:'switch', 'aria-checked':String(!!on), 'aria-label':label }, h('span', { text:on ? 'ON' : 'OFF' }));
        b.addEventListener('click', function(){
            var next = b.getAttribute('aria-checked') !== 'true';
            b.setAttribute('aria-checked', String(next));
            b.firstChild.textContent = next ? 'ON' : 'OFF';
            set(next); touch();
        });
        return b;
    }
    var toastTimer;
    function toast(msg){
        $('toast').textContent = msg;
        $('toast').classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function(){ $('toast').classList.remove('show'); }, 3200);
    }
    function dialog(content){
        var box = h('div', { class:'dialog', role:'dialog', 'aria-modal':'true' }, content);
        var back = h('div', { class:'back' }, box);
        function close(){ back.remove(); document.removeEventListener('keydown', key); }
        function key(e){ if(e.key === 'Escape') close(); }
        document.addEventListener('keydown', key);
        back.addEventListener('pointerdown', function(e){ if(e.target === back) close(); });
        document.body.appendChild(back);
        var first = box.querySelector('textarea,input,button');
        if(first) first.focus();
        return close;
    }
    function confirmBox(message, yes, then){
        var close = dialog([
            h('h3', { text:message }),
            h('div', { class:'acts' },
                h('button', { type:'button', class:'btn line', text:'رجوع', on:{ click:function(){ close(); } } }),
                h('button', { type:'button', class:'btn', text:yes, on:{ click:function(){ close(); then(); } } }))
        ]);
    }
    function copy(v){ return JSON.parse(JSON.stringify(v)); }
    function latin(v){ return String(v).replace(/[\u0660-\u0669]/g, function(c){ return c.charCodeAt(0) - 0x0660; }); }
    function time12(t){
        var h24 = parseInt(t.slice(0, 2), 10);
        return (h24 % 12 || 12) + ':' + t.slice(3, 5) + (h24 < 12 ? ' ص' : ' م');
    }
    function toMinutes(t){ return parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3, 5), 10); }
    function fromMinutes(m){ return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }

    /* ---------- السحابة ---------- */
    function Fail(code){ var e = new Error(code); e.code = code; return e; }
    function auth(body, grant){
        return fetch(SB + '/auth/v1/token?grant_type=' + grant, { method:'POST', headers:{ apikey:KEY, 'Content-Type':'application/json' }, body:JSON.stringify(body) })
            .then(function(res){
                if(!res.ok) throw Fail(res.status === 400 ? 'wrong' : 'server');
                return res.json();
            }).then(function(j){
                session = { access:j.access_token, refresh:j.refresh_token, until:Date.now() + ((j.expires_in || 3600) - 60) * 1000 };
                sessionStorage.setItem(SESSION, JSON.stringify(session));
            });
    }
    function token(){
        if(!session) return Promise.reject(Fail('login'));
        if(Date.now() < session.until) return Promise.resolve(session.access);
        return auth({ refresh_token:session.refresh }, 'refresh_token').then(function(){ return session.access; })
            .catch(function(e){ if(e.code === 'wrong'){ signOut(); throw Fail('login'); } throw e; });
    }
    function api(path, options){
        var o = options || {};
        return token().then(function(t){
            var headers = { apikey:KEY, Authorization:'Bearer ' + t };
            if(o.json !== undefined){ headers['Content-Type'] = 'application/json'; headers.Prefer = 'return=representation'; }
            if(o.type) headers['Content-Type'] = o.type;
            return fetch(SB + path, { method:o.method || 'GET', headers:headers, body:o.json !== undefined ? JSON.stringify(o.json) : o.body });
        }).then(function(res){
            if(res.status === 401){ signOut(); throw Fail('login'); }
            if(res.status === 404 && path.indexOf('/rest/') === 0) throw Fail('setup');
            if(!res.ok) throw Fail('server');
            return res.status === 204 ? null : res.json();
        });
    }
    var ERRORS = {
        wrong:'الإيميل أو الباسورد غلط.',
        setup:'لسه فاضل خطوة تجهيز لوحة التحكم في Supabase.',
        member:'الحساب ده مش حساب العيادة.',
        login:'ادخل تاني.',
        server:'السيرفر ما ردش. جرّب تاني.'
    };
    function say(e){ return ERRORS[e && e.code] || 'مفيش نت، أو السيرفر ما ردش. جرّب تاني.'; }

    function load(){
        return Promise.all([
            api('/rest/v1/web_booking_settings?select=enabled,hours_from,hours_to,slot_minutes,closed_days'),
            api('/rest/v1/site_content?select=data')
        ]).then(function(r){
            if(!r[0] || !r[0].length) throw Fail('member');
            if(!r[1] || !r[1].length) throw Fail('setup');
            booking = r[0][0];
            saved = merge(r[1][0].data || {});
        });
    }
    function merge(data){
        var all = copy(DEFAULTS);
        for(var k in data) all[k] = data[k];
        return all;
    }
    // نقرا آخر نسخة ونغيّر الجزء بتاعنا بس، عشان حفظ قسم مايمسحش قسم تاني
    function saveSections(sections){
        return api('/rest/v1/site_content?select=data').then(function(rows){
            if(!rows.length) throw Fail('setup');
            var data = rows[0].data || {};
            for(var k in sections) data[k] = sections[k];
            return api('/rest/v1/site_content?only_row=eq.true', { method:'PATCH', json:{ data:data, updated_at:new Date().toISOString() } });
        }).then(function(rows){
            if(!rows || !rows.length) throw Fail('member');
            for(var k in sections) saved[k] = copy(sections[k]);
        });
    }

    /* ---------- الأقسام ---------- */
    var views = {};

    views.reviews = function(box){
        var r = draft.reviews;
        $('head-action').appendChild(h('button', { type:'button', class:'btn', id:'add-review', text:'إضافة رأي', on:{ click:function(){ editReview(-1); } } }));
        box.appendChild(h('div', { class:'card' }, h('div', { class:'grid2' },
            field('التقييم اللي ظاهر', input(r.rating, function(v){ r.rating = latin(v); }, { max:3, class:'ltr' }), 'زي اللي على خرائط جوجل، مثلاً 5.0'),
            field('عدد التقييمات', input(r.count, function(v){ r.count = parseInt(latin(v), 10) || 0; }, { max:5, class:'ltr' })))));
        r.items.forEach(function(item, i){
            box.appendChild(h('div', { class:'row' + (item.on === false ? ' off' : '') },
                h('div', { class:'body' },
                    h('b', { text:item.text }),
                    h('small', {}, item.name + ' · ' + item.source, h('i', { text:'★★★★★'.slice(0, item.stars || 5) }))),
                h('div', { class:'acts' },
                    h('button', { type:'button', class:'btn line small', text:'تعديل', on:{ click:function(){ editReview(i); } } }),
                    h('button', { type:'button', class:'btn danger small', text:'حذف', on:{ click:function(){
                        confirmBox('تحذف رأي ' + item.name + '؟', 'احذف', function(){ r.items.splice(i, 1); touch(); render(); });
                    } } })),
                toggle(item.on !== false, 'إظهار رأي ' + item.name, function(v){ item.on = v; render(); })));
        });
        if(!r.items.length) box.appendChild(h('p', { class:'hint', text:'مفيش آراء. دوس «إضافة رأي».' }));
    };

    function editReview(index){
        var items = draft.reviews.items;
        var x = index < 0 ? { text:'', name:'', source:'على جوجل', stars:5, on:true } : copy(items[index]);
        var msg = h('p', { class:'msg' });
        var text = h('textarea', { maxlength:220, value:x.text });
        var name = h('input', { type:'text', maxlength:30, value:x.name });
        var source = h('select', {}, ['على جوجل','على واتساب','من العيادة'].map(function(s){ return h('option', { value:s, text:s }); }));
        var stars = h('select', {}, [5,4,3,2,1].map(function(n){ return h('option', { value:n, text:'★★★★★'.slice(0, n) }); }));
        source.value = x.source; stars.value = x.stars;
        function done(){
            if(!text.value.trim()){ msg.textContent = 'اكتب كلام المريض.'; text.focus(); return; }
            if(!name.value.trim()){ msg.textContent = 'اكتب الاسم.'; name.focus(); return; }
            var item = { text:text.value.trim(), name:name.value.trim(), source:source.value, stars:+stars.value, on:x.on };
            if(index < 0) items.push(item); else items[index] = item;
            close(); touch(); render();
        }
        var close = dialog([
            h('h3', { text:index < 0 ? 'رأي جديد' : 'تعديل الرأي' }),
            field('كلام المريض', text, 'اكتبه زي ما قاله.'),
            field('الاسم الأول', name),
            h('div', { class:'grid2' }, field('جه منين', source), field('النجوم', stars)),
            msg,
            h('div', { class:'acts' },
                h('button', { type:'button', class:'btn line', text:'إلغاء', on:{ click:function(){ close(); } } }),
                h('button', { type:'button', class:'btn', id:'review-done', text:'تم', on:{ click:done } }))
        ]);
        text.addEventListener('keydown', function(e){ if(e.key === 'Enter' && !e.shiftKey){ e.preventDefault(); name.focus(); } });
        name.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); done(); } });
    }

    views.hours = function(box){
        var hr = draft.hours, n = draft.notice, b = draft.booking;
        var times = [];
        for(var m = 7 * 60; m <= 23 * 60 + 30; m += 30) times.push([fromMinutes(m), time12(fromMinutes(m))]);
        var last = h('p', { class:'hint', id:'last-slot' });
        function paintLast(){
            var end = toMinutes(hr.to) - b.slot;
            last.textContent = end >= toMinutes(hr.from) ? 'آخر ميعاد ينفع يتحجز من الموقع: ' + time12(fromMinutes(end)) : 'وقت القفل لازم يكون بعد وقت الفتح.';
        }
        if(mismatch()){
            var live = liveHours();
            box.appendChild(h('div', { class:'card warn', id:'mismatch' },
                h('b', { text:'الحجز من الموقع شغال دلوقتي من ' + time12(live.from) + ' إلى ' + time12(live.to) + '، والمكتوب في الموقع من ' + time12(saved.hours.from) + ' إلى ' + time12(saved.hours.to) + '.' }),
                h('p', { class:'hint', text:'ظبّط المواعيد تحت ودوس «حفظ ونشر» عشان الاتنين يبقوا واحد.' })));
        }
        box.appendChild(h('div', { class:'card' },
            h('h3', { text:'مواعيد العيادة' }),
            h('div', { class:'grid3' },
                field('من', select(times, hr.from, function(v){ hr.from = v; paintLast(); })),
                field('إلى', select(times, hr.to, function(v){ hr.to = v; paintLast(); })),
                field('مدة الكشف', select([[15,'ربع ساعة'],[20,'20 دقيقة'],[30,'نص ساعة'],[45,'45 دقيقة'],[60,'ساعة']], b.slot, function(v){ b.slot = +v; paintLast(); }))),
            h('p', { class:'f', style:'font-weight:700;margin:16px 0 8px', text:'أيام الإجازة' }),
            h('div', { class:'chips' }, [6,0,1,2,3,4,5].map(function(d){
                var chip = h('button', { type:'button', class:'chip', 'data-day':d, 'aria-pressed':String(hr.closed.indexOf(d) >= 0), text:DAYS[d] });
                chip.addEventListener('click', function(){
                    var at = hr.closed.indexOf(d);
                    if(at >= 0) hr.closed.splice(at, 1); else hr.closed.push(d);
                    chip.setAttribute('aria-pressed', String(at < 0)); touch();
                });
                return chip;
            })),
            last));
        paintLast();
        box.appendChild(h('div', { class:'card' },
            h('div', { class:'line-sw' }, 'الحجز من الموقع', toggle(b.enabled, 'الحجز من الموقع', function(v){ b.enabled = v; })),
            h('p', { class:'hint', text:'لو غيرت المواعيد من برنامج العيادة، الموقع هياخد الجديد لوحده.' })));
        var note = input(n.text, function(v){ n.text = v; }, { max:120 });
        note.id = 'notice-text';
        box.appendChild(h('div', { class:'card' },
            h('div', { class:'line-sw', style:'margin-bottom:12px' }, 'إعلان فوق الموقع', toggle(n.on, 'إعلان فوق الموقع', function(v){ n.on = v; })),
            field('الكلام', note, 'مثلاً: العيادة إجازة يوم الأحد الجاي.')));
    };

    views.contact = function(box){
        var c = draft.contact;
        box.appendChild(h('div', { class:'card' },
            h('div', { class:'grid2' },
                field('الموبايل والواتساب', input(c.mobile, function(v){ c.mobile = latin(v); }, { max:14, class:'ltr', type:'tel' })),
                field('الأرضي', input(c.landline, function(v){ c.landline = latin(v); }, { max:14, class:'ltr', type:'tel' }), 'سيبه فاضي لو مش عايزه يظهر.'))));
        box.appendChild(h('div', { class:'card' },
            field('العنوان', input(c.address, function(v){ c.address = v; }, { area:true, max:200 })),
            h('div', { style:'height:14px' }),
            field('لينك خرائط جوجل', input(c.map, function(v){ c.map = v.trim(); }, { max:400, class:'ltr', type:'url' }))));
    };

    views.texts = function(box){
        var t = draft.texts, p = draft.photos;
        box.appendChild(h('div', { class:'card' },
            h('h3', { text:'أول الصفحة' }),
            h('div', { class:'grid2' },
                field('التخصص تحت الاسم', input(t.spec, function(v){ t.spec = v; }, { max:70 })),
                field('العضوية', input(t.memb, function(v){ t.memb = v; }, { max:70 })))));
        box.appendChild(h('div', { class:'card' },
            h('h3', { text:'التخصصات' }),
            h('div', { class:'grid3' }, t.specialties.map(function(s, i){
                return h('div', {},
                    field('التخصص ' + (i + 1), input(s.title, function(v){ s.title = v; }, { max:30 })),
                    h('div', { style:'height:10px' }),
                    field('وصفه', input(s.desc, function(v){ s.desc = v; }, { area:true, max:120 })));
            }))));
        box.appendChild(h('div', { class:'card' },
            h('h3', { text:'عن الدكتور' }),
            field('النبذة', input(t.about, function(v){ t.about = v; }, { area:true, max:500 })),
            h('p', { style:'font-weight:700;margin:16px 0 8px', text:'صورة الدكتور' }),
            h('div', { class:'photos' }, p.doctor ? photo(p.doctor, function(){ p.doctor = ''; }) : null),
            picker(p.doctor ? 'غيّر الصورة' : 'ارفع صورة', false, function(urls){ p.doctor = urls[0]; })));
        box.appendChild(h('div', { class:'card' },
            h('h3', { text:'صور العيادة' }),
            h('div', { class:'photos' }, p.gallery.map(function(url, i){ return photo(url, function(){ p.gallery.splice(i, 1); }); })),
            picker('ارفع صور', true, function(urls){ p.gallery = p.gallery.concat(urls).slice(0, 12); }),
            h('p', { class:'hint', text:'لحد 12 صورة. ماترفعش صور فيها مرضى.' })));
    };

    function photo(url, remove){
        return h('div', { class:'photo' }, h('img', { src:url, alt:'' }),
            h('button', { type:'button', class:'btn danger small', text:'شيل', on:{ click:function(){ remove(); touch(); render(); } } }));
    }
    function shrink(file){
        return new Promise(function(resolve, reject){
            var url = URL.createObjectURL(file), img = new Image();
            img.onload = function(){
                var scale = Math.min(1, 1400 / Math.max(img.width, img.height));
                var c = document.createElement('canvas');
                c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
                var g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
                g.drawImage(img, 0, 0, c.width, c.height);
                URL.revokeObjectURL(url);
                c.toBlob(function(b){ if(b) resolve(b); else reject(Fail('image')); }, 'image/jpeg', .84);
            };
            img.onerror = function(){ URL.revokeObjectURL(url); reject(Fail('image')); };
            img.src = url;
        });
    }
    function picker(label, many, add){
        var file = h('input', { type:'file', accept:'image/*', hidden:'' });
        if(many) file.multiple = true;
        var button = h('button', { type:'button', class:'btn line', text:label, on:{ click:function(){ file.click(); } } });
        file.addEventListener('change', function(){
            var files = Array.prototype.slice.call(file.files, 0, 12);
            if(!files.length) return;
            button.disabled = true; button.textContent = 'بيرفع...';
            var urls = [];
            files.reduce(function(chain, f){
                return chain.then(function(){ return shrink(f); }).then(function(blob){
                    var name = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
                    return api('/storage/v1/object/site/' + name, { method:'POST', body:blob, type:'image/jpeg' }).then(function(){ urls.push(PHOTOS + name); });
                });
            }, Promise.resolve())
            .catch(function(e){ toast(e.code === 'image' ? 'الصورة دي ما تنفعش، جرّب JPG أو PNG.' : say(e)); })
            .then(function(){
                if(urls.length){ add(urls); touch(); toast('اترفعت. دوس «حفظ ونشر» عشان تظهر.'); }
                render();
            });
        });
        return h('div', {}, button, file);
    }

    /* ---------- العرض والحفظ ---------- */
    function liveHours(){
        return { from:String(booking.hours_from).slice(0, 5), to:String(booking.hours_to).slice(0, 5),
            closed:String(booking.closed_days || '').split(',').filter(Boolean).map(Number).sort() };
    }
    function mismatch(){
        var live = liveHours(), site = saved.hours;
        return live.from !== site.from || live.to !== site.to || live.closed.join() !== site.closed.slice().sort().join();
    }
    function canSave(){ return !busy && (dirty || (tab === 'hours' && mismatch())); }
    function begin(name){
        tab = name; dirty = false;
        draft = copy(saved);
        draft.booking = { enabled:booking.enabled !== false, slot:+booking.slot_minutes || 30 };
        render();
        window.scrollTo(0, 0);
    }
    function render(){
        var y = window.scrollY;
        $('title').textContent = TITLES[tab];
        $('head-action').textContent = '';
        $('view').textContent = '';
        views[tab]($('view'));
        Array.prototype.forEach.call(document.querySelectorAll('.tab'), function(b){ b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
        paintSave();
        window.scrollTo(0, y);
    }
    function touch(){ dirty = true; paintSave(); }
    function paintSave(){
        $('savebar').classList.toggle('dirty', dirty);
        $('save-note').textContent = dirty ? 'فيه تعديلات لسه ما اتحفظتش' : 'كل حاجة محفوظة';
        $('save').disabled = !canSave();
    }

    function problem(){
        if(tab === 'reviews'){
            var rating = parseFloat(draft.reviews.rating);
            if(!(rating >= 1 && rating <= 5)) return 'التقييم لازم يكون من 1 لـ 5.';
        }
        if(tab === 'hours'){
            if(toMinutes(draft.hours.to) - toMinutes(draft.hours.from) < draft.booking.slot) return 'وقت القفل لازم يكون بعد وقت الفتح.';
            if(draft.hours.closed.length > 6) return 'لازم يوم واحد شغال على الأقل.';
            if(draft.notice.on && !draft.notice.text.trim()) return 'اكتب كلام الإعلان أو اقفله.';
        }
        if(tab === 'contact'){
            var c = draft.contact;
            if(!/^01[0125][0-9]{8}$/.test(c.mobile.replace(/\s/g, ''))) return 'رقم الموبايل لازم 11 رقم ويبدأ بـ 01.';
            if(c.landline && !/^0[0-9]{7,11}$/.test(c.landline.replace(/\s/g, ''))) return 'الرقم الأرضي مش مظبوط.';
            if(!c.address.trim()) return 'اكتب العنوان.';
            if(c.map && c.map.indexOf('https://') !== 0) return 'لينك الخريطة لازم يبدأ بـ https://';
        }
        return '';
    }

    function storedPhotos(p){ return [p.doctor].concat(p.gallery || []).filter(function(u){ return u && u.indexOf(PHOTOS) === 0; }); }

    function save(){
        if(!canSave()) return;
        var bad = problem();
        if(bad){ toast(bad); return; }
        busy = true; paintSave(); $('save-label').textContent = 'بيحفظ...';
        var job, gone = [];
        if(tab === 'reviews') job = saveSections({ reviews:draft.reviews });
        else if(tab === 'contact'){
            draft.contact.mobile = draft.contact.mobile.replace(/\s/g, '');
            draft.contact.landline = draft.contact.landline.replace(/\s/g, '');
            job = saveSections({ contact:draft.contact });
        }
        else if(tab === 'texts'){
            var keep = storedPhotos(draft.photos);
            gone = storedPhotos(saved.photos).filter(function(u){ return keep.indexOf(u) < 0; });
            job = saveSections({ texts:draft.texts, photos:draft.photos });
        }
        else {
            var hr = draft.hours, b = draft.booking;
            var closed = hr.closed.slice().sort();
            job = api('/rest/v1/web_booking_settings?only_row=eq.true', { method:'PATCH', json:{
                enabled:b.enabled, hours_from:hr.from, hours_to:hr.to, slot_minutes:b.slot, closed_days:closed.join(','), updated_at:new Date().toISOString() } })
                .then(function(rows){
                    if(!rows || !rows.length) throw Fail('member');
                    booking = rows[0];
                    return saveSections({ hours:{ from:hr.from, to:hr.to, closed:closed }, notice:draft.notice });
                });
        }
        job.then(function(){
            dirty = false;
            toast('اتحفظ ونزل على الموقع.');
            // الصور اللي اتشالت تتمسح من المخزن كمان
            gone.forEach(function(u){ api('/storage/v1/object/site/' + u.slice(PHOTOS.length), { method:'DELETE' }).catch(function(){}); });
        }).catch(function(e){ toast(say(e)); })
        .then(function(){ busy = false; $('save-label').textContent = 'حفظ ونشر'; if(!dirty) render(); else paintSave(); });
    }

    /* ---------- الدخول ---------- */
    function showLogin(msg){
        $('app').hidden = true; $('login').hidden = false;
        $('login-msg').textContent = msg || '';
        $('email').focus();
    }
    var kept = null;    // تعديلات ما اتحفظتش وقت الخروج التلقائي
    function signOut(message){
        // نلغي الجلسة على السيرفر كمان، مش من المتصفح بس
        if(session) fetch(SB + '/auth/v1/logout?scope=local', { method:'POST', headers:{ apikey:KEY, Authorization:'Bearer ' + session.access }, keepalive:true }).catch(function(){});
        session = null; dirty = false;
        sessionStorage.removeItem(SESSION);
        Array.prototype.forEach.call(document.querySelectorAll('.back'), function(b){ b.remove(); });
        $('view').textContent = '';
        showLogin(typeof message === 'string' ? message : '');
    }
    // خروج لوحده بعد نص ساعة من غير استخدام
    var IDLE = 30 * 60 * 1000, lastUse = Date.now();
    function checkIdle(){
        if(!session || Date.now() - lastUse < IDLE) return;
        if(dirty) kept = { tab:tab, draft:copy(draft) };
        signOut('خرجت لوحدك بعد نص ساعة من غير استخدام.');
    }
    ['pointerdown','keydown','scroll'].forEach(function(ev){ window.addEventListener(ev, function(){ checkIdle(); lastUse = Date.now(); }, true); });
    setInterval(checkIdle, 30000);
    function enter(){
        return load().then(function(){
            $('login').hidden = true; $('app').hidden = false;
            lastUse = Date.now();
            if(kept){ begin(kept.tab); draft = kept.draft; kept = null; dirty = true; render(); }
            else begin(tab);
        });
    }

    $('login-form').addEventListener('submit', function(e){
        e.preventDefault();
        var email = $('email').value.trim(), pass = $('pass').value;
        if(!email || !pass){ $('login-msg').textContent = 'اكتب الإيميل والباسورد.'; return; }
        $('login-btn').disabled = true; $('login-msg').textContent = '';
        auth({ email:email, password:pass }, 'password').then(enter)
            .then(function(){ $('pass').value = ''; })
            .catch(function(err){
                if(err.code === 'member') signOut(say(err));
                $('login-msg').textContent = say(err);
            })
            .then(function(){ $('login-btn').disabled = false; });
    });
    $('email').addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); $('pass').focus(); } });
    $('logout').addEventListener('click', function(){
        kept = null;
        if(dirty) confirmBox('فيه تعديلات ما اتحفظتش. تخرج من غير حفظ؟', 'اخرج', signOut);
        else signOut();
    });
    $('tabs').addEventListener('click', function(e){
        var name = e.target.dataset && e.target.dataset.tab;
        if(!name || name === tab) return;
        if(dirty) confirmBox('فيه تعديلات ما اتحفظتش. تسيبها؟', 'سيبها', function(){ begin(name); });
        else begin(name);
    });
    $('save').addEventListener('click', save);
    document.addEventListener('keydown', function(e){
        if((e.ctrlKey || e.metaKey) && e.code === 'KeyS'){ e.preventDefault(); save(); }
    });
    document.addEventListener('keydown', function(e){
        if(e.key !== 'Enter' || e.shiftKey || !e.target.matches('#view input, #view select, #view textarea')) return;
        e.preventDefault();
        var fields = Array.prototype.slice.call(document.querySelectorAll('#view input:not([type=file]), #view select, #view textarea'));
        var next = fields[fields.indexOf(e.target) + 1];
        if(next) next.focus(); else save();
    });
    window.addEventListener('beforeunload', function(e){ if(dirty){ e.preventDefault(); e.returnValue = ''; } });

    localStorage.removeItem(SESSION);   // النسخة القديمة كانت بتفضل محفوظة
    try{ session = JSON.parse(sessionStorage.getItem(SESSION)); }catch(e){}
    if(session) enter().catch(function(e){ showLogin(say(e)); });
    else showLogin();
})();
