import './style.css';
import { getHello } from './api';

const button = document.querySelector<HTMLButtonElement>('#ping')!;
const output = document.querySelector<HTMLPreElement>('#output')!;

button.addEventListener('click', async () => {
  output.textContent = 'Caricamento…';
  try {
    const data = await getHello();
    output.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    output.textContent = `Errore: ${(err as Error).message}`;
  }
});
