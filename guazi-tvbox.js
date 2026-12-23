/*
 * 瓜子影视 - TVBox 通用 csp(JS) 源
 * 由「瓜子视频.py」移植：App 设备号登录 + /Pc 接口
 * 接口基址：https://api.bp7kprw.com/Pc（备用 sdapi.cfxyr5z.com、api.yamkxn4.com）
 */
var rule = {
    title: '瓜子影视',
    host: 'https://api.bp7kprw.com',
    homeUrl: '',
    url: '',
    searchUrl: '',
    searchable: 2,
    quickSearch: 1,
    filterable: 0,
    headers: { 'User-Agent': 'Dart/3.11 (dart:io)' },
    timeout: 15000,
    play_parse: true,
    lazy: '',
    limit: 6,
    double: false,
    class_parse: ''
};

var HOSTS = [
    'https://api.bp7kprw.com/Pc',
    'https://sdapi.cfxyr5z.com/Pc',
    'https://api.yamkxn4.com/Pc',
    'https://api.yamkxnx4.com/Pc'
];
var API_VER = '1.0.5.0';
var APP_CODE = 'QZ001';
var UA_APP = 'Dart/3.11 (dart:io)';
var PLAYER_UA = 'Dart/3.11 (dart:io)';
var TOKEN = '';
var UID = '85bfe923993994ce';

function _hdr(withToken) {
    var h = {
        'content-type': 'application/json',
        'app-ver': API_VER,
        'api-ver': API_VER,
        'code': APP_CODE,
        'User-Agent': UA_APP,
        'Accept': '*/*'
    };
    if (withToken && TOKEN) h['token'] = TOKEN;
    return h;
}

function _raw(base, path, body, withToken) {
    var r = req(base + path, {
        method: 'POST',
        body: JSON.stringify(body || {}),
        headers: _hdr(withToken),
        timeout: 12000
    });
    var s = '';
    if (typeof r === 'string') s = r;
    else if (r && typeof r.content === 'string') s = r.content;
    else if (r && r.body !== undefined) s = String(r.body);
    if (!s) return null;
    try { return JSON.parse(s); } catch (e) { return null; }
}

function _post(path, body, withToken) {
    if (withToken === undefined) withToken = true;
    for (var i = 0; i < HOSTS.length; i++) {
        var j = _raw(HOSTS[i], path, body, withToken);
        if (j && j.code !== undefined) return j;
    }
    return null;
}

function _login() {
    if (TOKEN) return true;
    var body = { phone_type: 12, uid: UID };
    var j = _post('/Authentication/Device/signIn', body, false);
    var d = (j && j.data) || {};
    if (!d.token) {
        j = _post('/Authentication/Device/signUp', body, false);
        d = (j && j.data) || {};
        if (!d.token) {
            j = _post('/Authentication/Device/signIn', body, false);
            d = (j && j.data) || {};
        }
    }
    if (d.token) { TOKEN = d.token; return true; }
    return false;
}

function _call(path, body) {
    if (!_login()) return null;
    var j = _post(path, body, true);
    if (j && (j.code === 401 || String(j.msg || '').indexOf('请先登录') > -1)) {
        TOKEN = '';
        if (_login()) j = _post(path, body, true);
    }
    return j;
}

var _EMOJI = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D\u20E3]/g;

function _clean(n) {
    var s = String(n || '').replace(_EMOJI, '').trim();
    return s || String(n || '').trim();
}

function _pic(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (u.indexOf('//') === 0) u = 'https:' + u;
    if (u.indexOf('http://') === 0) u = 'https://' + u.substring(7);
    if (u.indexOf('images.jjawa.com/') > -1) {
        var rest = u.split('images.jjawa.com/')[1];
        if (rest.indexOf('admin/') === 0) return 'https://img.ms39pn.com/cdn-cgi/image/quality=80,height=261/' + rest;
        return 'https://img2.ms39pn.com/' + rest;
    }
    if (u.indexOf('images.67c6c7a.com/') > -1) {
        return 'https://img2.ms39pn.com/' + u.split('images.67c6c7a.com/')[1];
    }
    return u;
}

function _vod(it) {
    if (!it || it.vod_id === undefined || it.vod_id === null || it.vod_id === '') return null;
    var remarks = it.vod_continu || it.new_continue || it.vod_remarks || it.vod_title || '';
    var year = String(it.vod_year || (it.vod_filmtime || '').substring(0, 4) || '');
    return {
        vod_id: String(it.vod_id),
        vod_name: _clean(it.vod_name || it.c_name || it.vod_title || ''),
        vod_pic: _pic(it.vod_pic || it.c_pic || it.pic || it.vod_picthumb || ''),
        vod_remarks: String(remarks).replace(/[#$]/g, ' '),
        vod_year: year,
        vod_area: String(it.vod_area || ''),
        vod_actor: String(it.vod_actor || ''),
        vod_director: String(it.vod_directed || ''),
        vod_content: String(it.vod_use_content || it.vod_content || ''),
        vod_score: String(it.vod_scroe || '')
    };
}

function _homeList() {
    var out = [];
    var j = _call('/Index/CategoryList', { pid: 1 });
    var d = (j && j.data) || {};
    var groups = d.list || [];
    for (var g = 0; g < groups.length; g++) {
        var items = groups[g].list || [];
        for (var i = 0; i < items.length; i++) {
            var v = _vod(items[i]);
            if (v) out.push(v);
        }
    }
    var banner = d.banner || [];
    for (var b = 0; b < banner.length; b++) {
        var bv = _vod({
            vod_id: banner[b].vod_id,
            vod_name: banner[b].title,
            vod_pic: banner[b].vod_pic || banner[b].slide_pic,
            vod_remarks: banner[b].vod_type_name,
            vod_content: banner[b].content
        });
        if (bv) out.unshift(bv);
    }
    var seen = {};
    var res = [];
    for (var k = 0; k < out.length; k++) {
        if (!seen[out[k].vod_id]) { seen[out[k].vod_id] = 1; res.push(out[k]); }
    }
    return res;
}

function home(filter) {
    var classes = [{ type_id: 'home', type_name: '推荐' }];
    var seen = { home: 1 };
    var j = _call('/Index/indexPid', {});
    var ip = (j && j.data) || [];
    if (ip && ip.length) {
        for (var i = 0; i < ip.length; i++) {
            var x = ip[i];
            if (x && x.type === 'video' && x.pid) {
                var tid = 'pid_' + x.pid;
                var nm = _clean(x.name || '');
                if (!seen[tid] && nm) { seen[tid] = 1; classes.push({ type_id: tid, type_name: nm }); }
            }
        }
    }
    return JSON.stringify({ class: classes, filters: {}, list: filter ? [] : _homeList() });
}

function homeVod() {
    return JSON.stringify({ list: _homeList() });
}

function category(tid, pg, filter, ext) {
    var page = parseInt(pg || 1);
    var size = 20;
    var t = String(tid || '');
    var vods = [];
    var total = 0;
    if (t === 'home') {
        vods = page === 1 ? _homeList() : [];
        return JSON.stringify({ page: 1, pagecount: 1, limit: size, total: vods.length, list: vods });
    }
    if (t.indexOf('show_') === 0) {
        var parts = t.split('_');
        var j1 = _call('/Category/GetModuleList', {
            show_id: parts[1] || '',
            show_pid: parts[2] || '',
            page: page,
            pageSize: size
        });
        var d1 = (j1 && j1.data) || {};
        var l1 = d1.list || [];
        total = parseInt(d1.total || l1.length || 0);
        for (var a = 0; a < l1.length; a++) { var va = _vod(l1[a]); if (va) vods.push(va); }
    } else {
        var pid = t.indexOf('pid_') === 0 ? t.substring(4) : t;
        var j2 = _call('/Category/GetChoiceList', { pid: pid, page: page, pageSize: size });
        var d2 = (j2 && j2.data) || {};
        var l2 = d2.list || [];
        total = parseInt(d2.total || l2.length || 0);
        for (var b = 0; b < l2.length; b++) { var vb = _vod(l2[b]); if (vb) vods.push(vb); }
        if (!vods.length && page === 1) {
            var j3 = _call('/Index/CategoryList', { pid: pid });
            var groups = ((j3 && j3.data) || {}).list || [];
            for (var g = 0; g < groups.length; g++) {
                var its = groups[g].list || [];
                for (var h = 0; h < its.length; h++) { var vc = _vod(its[h]); if (vc) vods.push(vc); }
            }
            total = vods.length;
        }
    }
    var pagecount = total > 0 ? Math.ceil(total / size) : 1;
    return JSON.stringify({ page: page, pagecount: pagecount, limit: size, total: total || vods.length, list: vods });
}

function detail(id) {
    var vid = String(id || '');
    if (vid.indexOf('/') > -1) vid = vid.split('/')[0];
    var j = _call('/Resource/GetVodInfo', { vod_id: vid });
    var vi = ((j && j.data) || {}).vodInfo || {};
    if (!vi || !vi.vod_id) return JSON.stringify({ list: [] });
    var vod = {
        vod_id: String(vi.vod_id),
        vod_name: _clean(vi.vod_name || ''),
        vod_pic: _pic(vi.pic || vi.vod_pic || vi.pre_video_pic || ''),
        vod_year: String(vi.vod_year || ''),
        vod_area: String(vi.vod_area || ''),
        vod_actor: String(vi.vod_actor || ''),
        vod_director: String(vi.vod_director || ''),
        vod_remarks: String(vi.vod_continu || vi.vod_title || ''),
        vod_content: String(vi.vod_use_content || ''),
        vod_score: String(vi.vod_scroe || '')
    };
    var pl = _call('/Resource/GetOnePlayList', { vod_id: vid, page: 1, pageSize: 4000 });
    var urls = ((pl && pl.data) || {}).urls || [];
    var eps = [];
    for (var i = 0; i < urls.length; i++) {
        var u = urls[i];
        if (u && u.vurl_id !== undefined && u.vurl_id !== null && u.vurl_id !== '') {
            var nm = String(u.name || ('第' + (i + 1) + '集')).replace(/[#$]/g, ' ');
            eps.push(nm + '$' + u.vurl_id);
        }
    }
    if (eps.length) {
        vod.vod_play_from = '瓜子影视';
        vod.vod_play_url = eps.join('#');
    }
    return JSON.stringify({ list: [vod] });
}

function search(wd, quick, pg) {
    var page = parseInt(pg || 1);
    var j = _call('/Search/GetConditionList', {
        keywords: String(wd || ''),
        area: '', year: '', column: '', sort: '', lang: '', 'class': '',
        page: page, pageSize: 20
    });
    var d = (j && j.data) || {};
    var lst = d.list || [];
    var total = parseInt(d.total || lst.length || 0);
    var vods = [];
    for (var i = 0; i < lst.length; i++) {
        var v = _vod(lst[i]);
        if (v) {
            if (lst[i].vod_name) v.vod_name = _clean(lst[i].vod_name);
            if (lst[i].new_continue) v.vod_remarks = String(lst[i].new_continue);
            vods.push(v);
        }
    }
    var pagecount = total > 0 ? Math.ceil(total / 20) : 1;
    return JSON.stringify({ page: page, pagecount: pagecount, limit: 20, total: total || vods.length, list: vods });
}

function play(flag, id, flags) {
    var sid = String(id || '');
    if (sid.indexOf('vurl:') > -1) sid = sid.split('vurl:')[1];
    var vurlId = sid.replace(/[^0-9]/g, '');
    var j = _call('/Resource/vurlDetail', { vurl_id: parseInt(vurlId) });
    var data = (j && j.data) || [];
    if (!data || !data.length) return JSON.stringify({ parse: 0, url: '' });
    var best = data[0];
    var bestRes = -1;
    for (var i = 0; i < data.length; i++) {
        var r = parseInt(String(data[i].resolution || '0').replace(/[^0-9]/g, '') || '0');
        if (r > bestRes) { bestRes = r; best = data[i]; }
    }
    var url = best.url || '';
    if (url.indexOf('//') === 0) url = 'https:' + url;
    return JSON.stringify({
        parse: 0,
        jx: 0,
        url: url,
        header: { 'User-Agent': PLAYER_UA, 'Accept': '*/*' }
    });
}
