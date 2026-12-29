const list = [
  ['led-safe', 'Light an LED safely (5 to 20 mA)'],
  ['divider-3v3', 'Divide 9 V down to 3.3 V (±5%) for an ADC'],
  ['rc-1s', 'Make an RC time constant of about 1 s'],
  ['pot-dim', 'Dim an LED with a potentiometer'],
  ['pwm-motor', 'Drive a motor through a transistor with PWM'],
];
export default list.map(([id, title]) => ({ id, track: 'electronics', title, route: '#/circuits' }));
