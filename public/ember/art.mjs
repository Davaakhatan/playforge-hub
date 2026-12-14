const shapes = {
  fox: '<path fill="#f47a24" d="M49 76Q-3 95 3 39Q6 27 24 19Q14 51 45 45Z"/><path fill="#fff4da" d="M3 44Q2 27 26 17L21 40L14 35L12 46Z"/><path fill="#e86319" d="M32 53L72 54L75 91H62L56 77L47 91H33Z"/><path fill="#12d7cf" d="M34 48L73 52L65 66L37 60L12 69Z"/><path fill="#ff9226" d="M31 43L27 4L51 20L68 18L87 3L84 38L92 46L60 61L23 46Z"/><path fill="#432034" d="M34 16L45 25L35 32ZM80 15L70 25L79 32Z"/><path fill="#fff3d7" d="M24 44Q37 40 52 46L60 39L67 46L92 44Q59 77 24 44"/><path stroke="#29142b" stroke-width="5" stroke-linecap="round" d="M45 37V42M74 36V41M57 49H62"/><circle cx="55" cy="64" r="6" fill="#ffde59"/>',
  orb: '<path fill="#ff972c" d="M52 13Q51 36 68 40L70 29Q98 77 51 84Q11 83 28 39L35 48Z"/><path fill="#fff8a8" d="M52 31Q52 48 63 53Q76 75 49 78Q21 72 52 31"/><path fill="white" d="M24 9L27 20L36 23L27 26L24 37L21 26L12 23L21 20Z"/>',
  gate: '<path fill="#80faff" d="M25 87V42Q50 0 75 42V87Z"/><path stroke="#ffcf71" stroke-width="8" fill="none" d="M19 90V35Q50 -4 81 35V90M7 87H93M12 34H88"/><path fill="#fffbd0" d="M50 32L55 52L68 57L55 62L50 79L45 62L32 57L45 52Z"/>',
  key: '<path fill="none" stroke="#ffd263" stroke-width="10" d="M48 52L19 82M29 72L39 82M38 63L48 73"/><circle cx="62" cy="37" r="21" stroke="#fff2a8" stroke-width="10" fill="#eb9625"/>',
  lock: '<rect x="24" y="42" width="52" height="39" rx="7" fill="#ffcb66"/><path stroke="#ffe4aa" stroke-width="8" fill="none" d="M34 45V29A16 16 0 0 1 66 29V45"/><path stroke="#72412d" stroke-width="7" d="M50 54V70"/>',
  warp: '<ellipse cx="50" cy="50" rx="31" ry="25" fill="#331556" stroke="#d3a1ff" stroke-width="7"/><ellipse cx="50" cy="50" rx="15" ry="12" fill="#a575ff"/>',
  rock: '<path fill="#1d394b" d="M2 79L16 30L52 7L83 25L98 77L57 94Z"/><path fill="#396477" d="M16 30L52 7L83 25L65 48L31 52Z"/><path fill="#527d68" d="M16 30L52 7L83 25L61 34L37 30L26 45Z"/>',
  crack:
    '<path stroke="#ffc392" stroke-width="6" fill="none" d="M38 0L57 38L34 62L63 100M57 38L89 28"/>',
  thorn:
    '<path fill="#ffac99" d="M6 74L21 38L33 62L50 22L67 62L80 38L94 74Z"/>',
  eye: '<path fill="#ff9289" d="M4 50Q50 -7 96 50Q50 107 4 50"/><circle cx="50" cy="50" r="17" fill="#671c4f"/><circle cx="55" cy="45" r="6" fill="white"/>',
};
export const icon = (name, cls = '') =>
  '<svg aria-hidden="true" viewBox="0 0 100 100" class="' +
  cls +
  '">' +
  shapes[name] +
  '</svg>';
