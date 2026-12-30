// محتوى الموقع اللي بيتعدل من لوحة التحكم (admin.html).
// لو مفيش محتوى محفوظ أو النت واقع، الصفحة بتفضل بالكلام المكتوب فيها.
(function(){
    var SB = 'https://evuokfdiclptvedkckuu.supabase.co';
    var KEY = 'sb_publishable_Kb89knORciLkHAquxd8sqg_wwEFsfoe';   // مفتاح عام: قراءة محتوى الصفحة بس
    var STORE = 'dn_content';
    var SHOW = 9;   // عدد التقييمات الظاهرة، والباقي ورا زرار «المزيد»
    var PHOTOS = SB + '/storage/v1/object/public/site/';
    var DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    var root = document.documentElement;
    var lastReviews = '';

    function $(id){ return document.getElementById(id); }
    function all(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); }
    function str(v){ return typeof v === 'string' ? v.trim() : ''; }
    function text(key, value){ if(value) all('[data-c="' + key + '"]').forEach(function(el){ el.textContent = value; }); }

    function minutes(t){ var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : -1; }
    function time12(min, long){
        var h = Math.floor(min / 60) % 24, mm = ('0' + (min % 60)).slice(-2);
        return (h % 12 || 12) + ':' + mm + ' ' + (long ? (h < 12 ? 'صباحاً' : 'مساءً') : (h < 12 ? 'ص' : 'م'));
    }

    function hours(h){
        if(!h) return;
        var from = minutes(h.from), to = minutes(h.to);
        if(from < 0 || to <= from) return;
        var closed = (h.closed || []).filter(function(d){ return d >= 0 && d <= 6; });
        var names = [6,0,1,2,3,4,5].filter(function(d){ return closed.indexOf(d) >= 0; }).map(function(d){ return DAYS[d]; }).join(' و');
        window.siteHours = { from:from, to:to, closed:closed, fromText:time12(from, true), toText:time12(to, true) };
        var line = 'يومياً من ' + time12(from, true) + ' إلى ' + time12(to, true);
        text('hours', line + (names ? ' ما عدا ' + names + ' إجازة' : ''));
        text('hoursFaq', line + (names ? '، ويوم ' + names + ' إجازة' : '') + '.');
        text('closed', closed.length === 1 && closed[0] === 5 ? 'السبت للخميس، والجمعة إجازة' : names ? names + ' إجازة' : 'كل أيام الأسبوع');
        text('from', time12(from)); text('to', time12(to));
        if(window.updateStatus) window.updateStatus();
    }

    function contact(c){
        if(!c) return;
        var mobile = str(c.mobile).replace(/\D/g, ''), land = str(c.landline).replace(/\D/g, '');
        if(/^01[0125]\d{8}$/.test(mobile)){
            window.sitePhone = mobile;
            text('mobile', mobile);
            all('a[data-tel="m"]').forEach(function(a){ a.href = 'tel:+2' + mobile; });
            all('a[href*="api.whatsapp.com/send?phone="]').forEach(function(a){ a.href = a.href.replace(/phone=\d+/, 'phone=2' + mobile); });
        }
        // من غير رقم أرضي: سطره بيختفي
        all('a.num[data-tel="l"], #faq-land').forEach(function(el){ el.hidden = !land; });
        if(land){
            text('landline', land);
            all('a[data-tel="l"]').forEach(function(a){ a.href = 'tel:' + land; });
        }
        var address = str(c.address), map = str(c.map);
        text('address', address);
        if(/^https:\/\//.test(map)){
            var link = document.querySelector('a[data-c="map"]');
            // لينك خريطة جديد: الخريطة المضمّنة تدوّر على العنوان بدل المكان القديم
            if(link && link.getAttribute('href') !== map && address) window.siteMapSrc = 'https://www.google.com/maps?q=' + encodeURIComponent(address) + '&output=embed';
            all('a[data-c="map"]').forEach(function(a){ a.href = map; });
        }
    }

    function stars(n){
        var box = document.createElement('div'), ns = 'http://www.w3.org/2000/svg';
        box.className = 'stars';
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', n + ' من 5 نجوم');
        for(var i = 0; i < 5; i++){
            var svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use');
            svg.setAttribute('aria-hidden', 'true');
            if(i >= n) svg.setAttribute('class', 'off');
            use.setAttribute('href', '#i-star');
            svg.appendChild(use);
            box.appendChild(svg);
        }
        return box;
    }
    function el(tag, value){ var x = document.createElement(tag); if(value) x.textContent = value; return x; }

    // واحد من جوجل وواحد من العيادة بالتبادل، والزيادة من أي ناحية في الآخر
    function alternate(items){
        var clinic = [], google = [], out = [];
        items.forEach(function(x){ (str(x.source).indexOf('العيادة') >= 0 ? clinic : google).push(x); });
        for(var i = 0; i < Math.max(clinic.length, google.length); i++){
            if(google[i]) out.push(google[i]);
            if(clinic[i]) out.push(clinic[i]);
        }
        return out;
    }

    function reviews(r){
        if(!r) return;
        var sig = JSON.stringify(r);
        if(sig === lastReviews) return;
        lastReviews = sig;
        var rating = str(r.rating), count = +r.count;
        if(rating){
            $('rev-rating').textContent = rating;
            var old = document.querySelector('.rscore .stars');
            old.parentNode.replaceChild(stars(Math.round(parseFloat(rating)) || 5), old);
        }
        if(count > 0) $('rev-sub').textContent = 'تقييم العيادة على خرائط جوجل من ' + count + (count >= 3 && count <= 10 ? ' تقييمات.' : ' تقييم.');
        if(!Array.isArray(r.items)) return;
        var list = $('rev-list'), cta = $('rev-cta');
        all('#rev-list > li:not(.ask)').forEach(function(li){ li.remove(); });
        var shown = alternate(r.items.filter(function(x){ return x && x.on !== false && str(x.text); }));
        var more = $('rev-more-box');
        if(more) more.hidden = shown.length <= SHOW;
        shown.forEach(function(x, i){
            var li = el('li'), who = el('div'), info = el('span'), name = str(x.name) || 'مريض';
            li.className = i < SHOW ? 'rcard rv' : 'rcard rv extra';
            li.style.setProperty('--d', (i % 3 * 0.08) + 's');
            who.className = 'who';
            var initial = el('i', name.charAt(0));
            initial.setAttribute('aria-hidden', 'true');
            info.appendChild(el('b', name));
            info.appendChild(el('small', str(x.source)));
            who.appendChild(initial); who.appendChild(info);
            li.appendChild(stars(Math.min(5, Math.max(1, +x.stars || 5))));
            li.appendChild(el('q', str(x.text)));
            li.appendChild(who);
            list.insertBefore(li, cta);
            if(window.reveal) window.reveal(li); else li.classList.add('in');
        });
    }

    // زرار «المزيد من التقييمات»: يفتح الباقي ويقفله
    var moreButton = $('rev-more');
    if(moreButton) moreButton.addEventListener('click', function(){
        var list = $('rev-list'), open = list.classList.toggle('all');
        moreButton.setAttribute('aria-expanded', String(open));
        moreButton.textContent = open ? 'تقييمات أقل' : 'المزيد من التقييمات';
        if(open){
            // على الموبايل الكروت في صف واحد: نودّيه على أول كارت جديد
            var first = list.querySelector('.extra');
            if(first && list.scrollWidth > list.clientWidth) first.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' });
        }else{
            list.scrollLeft = 0;
            $('reviews').scrollIntoView({ behavior:'smooth' });
        }
    });

    function fitNotice(){
        var box = $('notice');
        if(!box.hidden) root.style.setProperty('--nh', box.offsetHeight + 'px');
    }
    function notice(n){
        var box = $('notice'), value = n && n.on ? str(n.text) : '';
        box.textContent = value;
        box.hidden = !value;
        root.classList.toggle('has-notice', !!value);
        if(value) fitNotice(); else root.style.removeProperty('--nh');
    }
    window.addEventListener('resize', fitNotice);

    function texts(t){
        if(!t) return;
        text('spec', str(t.spec));
        text('memb', str(t.memb));
        text('about', str(t.about));
        (t.specialties || []).forEach(function(s, i){
            text('sp' + i + 't', str(s && s.title));
            text('sp' + i + 'd', str(s && s.desc));
        });
    }

    // الصور من مخزن العيادة بس
    function ours(url){ return str(url).indexOf(PHOTOS) === 0; }
    function photos(p){
        if(!p) return;
        var doctor = $('doc-photo');
        doctor.hidden = !ours(p.doctor);
        if(ours(p.doctor)) doctor.src = p.doctor;
        var gallery = $('gallery'), list = (p.gallery || []).filter(ours);
        gallery.textContent = '';
        list.forEach(function(url){
            var img = el('img');
            img.src = url; img.alt = 'صورة من العيادة'; img.loading = 'lazy';
            gallery.appendChild(img);
        });
        gallery.hidden = !list.length;
    }

    function apply(c){
        if(!c || typeof c !== 'object') return;
        [[hours, c.hours], [contact, c.contact], [reviews, c.reviews], [notice, c.notice], [texts, c.texts], [photos, c.photos]].forEach(function(part){
            try{ part[0](part[1]); }catch(e){}
        });
    }

    try{ apply(JSON.parse(localStorage.getItem(STORE))); }catch(e){}
    fetch(SB + '/rest/v1/site_content?select=data', { headers:{ apikey:KEY } })
        .then(function(res){ return res.ok ? res.json() : null; })
        .then(function(rows){
            if(!rows || !rows[0]) return;
            apply(rows[0].data);
            try{ localStorage.setItem(STORE, JSON.stringify(rows[0].data)); }catch(e){}
        })
        .catch(function(){});
})();
