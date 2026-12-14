import { build } from 'esbuild';
import fs from 'node:fs';
const folder = 'public/ember/';
const read = (name) => fs.readFileSync(folder + name, 'utf8');
const asset = (name) =>
  'data:image/webp;base64,' +
  fs.readFileSync(folder + name + '.webp').toString('base64');
const bundle = await build({
  entryPoints: [folder + 'play.mjs'],
  bundle: true,
  format: 'esm',
  write: false,
  minify: true,
});
const css =
  read('style.css').replaceAll('moon.webp', asset('moon')) +
  Array.from(
    { length: 6 },
    (_, i) =>
      'body.play[data-realm="' +
      i +
      '"]:before{background-image:url(' +
      asset('realm' + i) +
      ')}',
  ).join('');
const html = read('index.html')
  .replace(/<link[^>]+>/, '<style>' + css + '</style>')
  .replace(
    /<script[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      bundle.outputFiles[0].text.replaceAll('</script', '<\\/script') +
      '</script>',
  );
fs.writeFileSync('Emberbound.html', html);
