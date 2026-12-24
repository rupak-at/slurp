import { S, clamp } from '../store.js';
/** Springy entrance shared by every model. Returns whether it is worth drawing. */
export function spring(st, inside) {
  if (S.reduced) st.pop = 1;
  else {
    const target = inside && S.reveal > 0.55 ? 1 : 0;
    st.v += ((target - st.pop) * (target ? 130 : 300) - st.v * (target ? 13 : 34)) * S.dt;
    st.pop = clamp(st.pop + st.v * S.dt, 0, 1.3);
  }
  return st.pop >= 0.02;
}
