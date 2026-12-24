const products = [
  { name: 'Moon mug', price: 2000, quantity: 0 },
  { name: 'Star pin', price: 500, quantity: 0 },
];
const catalog = document.querySelector('#catalog');
const cart = document.querySelector('#cart');
const checkout = document.querySelector('#checkout');
const status = document.querySelector('[role=status]');
let discount = 0;

const money = cents => `$${(cents / 100).toFixed(2)}`;

function row(list, text, action, onClick) {
  const item = document.createElement('li');
  item.textContent = text;
  const button = document.createElement('button');
  button.textContent = action;
  button.onclick = onClick;
  item.append(button);
  list.append(item);
}

function render(message = '') {
  cart.replaceChildren();
  let subtotal = 0;
  for (const product of products) {
    if (!product.quantity) continue;
    subtotal += product.price * product.quantity;
    row(cart, `${product.name} × ${product.quantity}`, `Remove ${product.name}`, () => {
      if (variant !== 'remove') product.quantity = 0;
      render();
    });
  }
  checkout.disabled = subtotal === 0;
  document.querySelector('[data-testid=total]').textContent = money(subtotal * (1 - discount));
  status.textContent = message;
}

for (const product of products) {
  row(catalog, `${product.name} · ${money(product.price)}`, `Add ${product.name}`, () => {
    product.quantity = variant === 'quantity' ? 1 : product.quantity + 1;
    render();
  });
}

document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const valid = event.target.elements.coupon.value === 'ORBIT10';
  discount = valid && variant !== 'discount' ? 0.1 : 0;
  render(valid ? 'Coupon applied' : 'Invalid coupon');
};

checkout.onclick = () => {
  if (variant !== 'checkout') {
    for (const product of products) product.quantity = 0;
  }
  discount = 0;
  document.querySelector('form').reset();
  render('Order confirmed');
};
render();
