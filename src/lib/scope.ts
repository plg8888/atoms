/**
 * 为生成的应用注入「项目级存储命名空间」。
 *
 * 背景：所有预览都跑在同一个源（srcDoc iframe / 发布页）下，共用 window.localStorage，
 * 不同项目若都用 atoms.todo.v1 这类键就会互相串数据。
 * 做法：在原 HTML 的 <head> 最前面插一段脚本，把 localStorage / sessionStorage
 * 包一层前缀（atoms.scope.<项目 id>.），应用代码完全不用改。
 */

function scopeScript(scope: string): string {
  const safe = scope.replace(/[^a-zA-Z0-9_-]/g, '')
  const prefix = `atoms.scope.${safe}.`
  const js = `(function(){
  var P = ${JSON.stringify(prefix)};
  function wrap(raw) {
    return {
      getItem: function (k) { return raw.getItem(P + k); },
      setItem: function (k, v) { raw.setItem(P + k, String(v)); },
      removeItem: function (k) { raw.removeItem(P + k); },
      clear: function () {
        var keys = [];
        for (var i = 0; i < raw.length; i++) {
          var k = raw.key(i);
          if (k && k.indexOf(P) === 0) keys.push(k);
        }
        for (var j = 0; j < keys.length; j++) raw.removeItem(keys[j]);
      },
      key: function (i) {
        var keys = [];
        for (var j = 0; j < raw.length; j++) {
          var k = raw.key(j);
          if (k && k.indexOf(P) === 0) keys.push(k);
        }
        return keys[i] ? keys[i].slice(P.length) : null;
      },
      get length() {
        var n = 0;
        for (var i = 0; i < raw.length; i++) {
          var k = raw.key(i);
          if (k && k.indexOf(P) === 0) n++;
        }
        return n;
      }
    };
  }
  try { Object.defineProperty(window, 'localStorage', { configurable: true, value: wrap(window.localStorage) }); } catch (e) {}
  try { Object.defineProperty(window, 'sessionStorage', { configurable: true, value: wrap(window.sessionStorage) }); } catch (e) {}
})();`

  return `<script>${js}</script>`
}

/** 给应用 HTML 加上项目级存储隔离；scope 建议用项目 id */
export function scopeHtml(html: string, scope: string): string {
  if (!html || !scope) return html
  const tag = scopeScript(scope)
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head([^>]*)>/i, `<head$1>${tag}`)
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html([^>]*)>/i, `<html$1><head>${tag}</head>`)
  return tag + html
}
