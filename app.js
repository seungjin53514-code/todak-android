
import {
    categories,
    badgeDefs,
    cafeProducts,
    restaurantProducts,
    hospitalData
} from './data.js';

import {
    read,
    save,
    clearProgress
} from './storage.js';

// =================================
// 기본 설정
// =================================

const $ = selector => {
    if (
        selector.startsWith('#') ||
        selector.startsWith('.') ||
        selector.startsWith('[')
    ) {
        return document.querySelector(selector);
    }

    return document.getElementById(selector);
};

let current = null;
let index = 0;
let answers = [];

let cafe = {};
let restaurant = {};
let hospital = {};

let cafeHistory = [];
let restaurantHistory = [];
let hospitalHistory = [];

// 금액 표시
function money(price) {
    return Number(price).toLocaleString('ko-KR') + '원';
}

// HTML 특수문자 처리
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[char]);
}

// =================================
// 페이지 이동
// =================================

function page(id) {
    document.querySelectorAll('.page').forEach(x => {
        x.classList.remove('active');
    });

    $(id).classList.add('active');
    window.scrollTo(0, 0);
}

function updateProgress(step, total) {
    $('step').textContent = `${step} / ${total} 단계`;

    $('bar').style.width =
        `${Math.min(step / total * 100, 100)}%`;
}

// 이전 단계 버튼
function addBackButton(show, callback = goBack) {
    if (!show) return;

    $('stage').insertAdjacentHTML(
        'afterbegin',
        `
        <button class="step-back" id="stepBack">
            ← 이전 단계
        </button>
        `
    );

    $('stepBack').onclick = callback;
}

// =================================
// 홈 화면
// =================================

function home() {
    $('categories').innerHTML = categories.map(c => `
        <button
            class="category"
            data-category="${c.id}"
        >
            <div style="font-size:38px">${c.emoji}</div>
            <strong>${c.name}</strong>
            <p>${c.desc}</p>
        </button>
    `).join('');

    document.querySelectorAll('[data-category]').forEach(button => {
        button.onclick = () => {
            start(button.dataset.category);
        };
    });

    page('home');
}

// =================================
// 학습 시작
// =================================

function start(id) {
    current = categories.find(c => c.id === id);

    index = 0;
    answers = [];

    cafeHistory = [];
    restaurantHistory = [];
    hospitalHistory = [];

    $('cat').textContent =
        current.emoji + ' ' + current.name + ' 연습';

    $('title').textContent = current.title;

    $('feedback').textContent = '';

    if (id === 'cafe') {
        cafe = {
            screen: 'menu',
            product: null,
            temperature: '',
            size: null,
            options: [],
            cart: [],
            orderType: '매장',
            hints: 0
        };

        page('practice');
        renderCafeScreen();
        return;
    }

    if (id === 'restaurant') {
        restaurant = {
            screen: 'menu',
            product: null,
            options: [],
            cart: [],
            orderType: '매장',
            hints: 0
        };

        page('practice');
        renderRestaurantScreen();
        return;
    }

    if (id === 'hospital') {
        hospital = {
            name: '',
            hints: 0
        };

        page('practice');
        renderHospital();
        return;
    }

    if (id === 'train') {
        page('practice');
        renderTrain();
        return;
    }

    page('practice');
    render();
}

// =================================
// 공통 뒤로 가기
// =================================

function goBack() {
    if (!current) return;

    // 카페
    if (current.id === 'cafe') {
        if (!cafeHistory.length) return;

        cafe.screen = cafeHistory.pop();
        renderCafeScreen();
        return;
    }

    // 식당
    if (current.id === 'restaurant') {
        if (!restaurantHistory.length) return;

        restaurant.screen = restaurantHistory.pop();
        renderRestaurantScreen();
        return;
    }

    // 병원
    if (current.id === 'hospital') {
        if (!hospitalHistory.length) return;

        const previous = hospitalHistory.pop();

        index = previous.index;
        answers = previous.answers;

        renderHospital();
        return;
    }

    // 기차
    if (current.id === 'train') {
        if (index <= 0) return;

        index--;
        answers.pop();

        renderTrain();
    }
}

// 카페 화면 이동
function navigateCafe(screen) {
    cafeHistory.push(cafe.screen);
    cafe.screen = screen;

    renderCafeScreen();
}

// 식당 화면 이동
function navigateRestaurant(screen) {
    restaurantHistory.push(restaurant.screen);
    restaurant.screen = screen;

    renderRestaurantScreen();
}

// 병원 화면 이동 기록
function saveHospitalHistory() {
    hospitalHistory.push({
        index: index,
        answers: [...answers]
    });
}

// =================================
// 카페
// =================================

// 카페 화면 연결
function renderCafeScreen() {
    const screens = {
        menu: renderCafeMenu,
        temperature: renderCafeTemperature,
        size: renderCafeSize,
        options: renderCafeOptions,
        cart: renderCafeCart,
        orderType: renderCafeOrderType,
        confirm: renderCafeConfirm,
        payment: renderCafePayment
    };

    const renderFunction = screens[cafe.screen];

    if (renderFunction) {
        renderFunction();
    }
}

// 카페 메뉴
function renderCafeMenu() {
    $('step').textContent = '1 / 8 단계';
    $('bar').style.width = '12.5%';

    $('stage').innerHTML = `
        <h2>메뉴를 골라 주세요</h2>
        <p>마시고 싶은 음료를 선택해 보세요.</p>

        <div class="choices">
            ${cafeProducts.map((p, i) => `
                <button
                    class="product-card"
                    data-product="${i}"
                >
                    <span style="font-size:35px">${p.emoji}</span>
                    <strong>${p.name}</strong>
                    <span>${money(p.price)}</span>
                </button>
            `).join('')}
        </div>

        <button id="cafeCartButton">
            🛒 장바구니 보기 (${cafe.cart.length})
        </button>
    `;

    addBackButton(cafeHistory.length > 0);

    document.querySelectorAll('[data-product]').forEach(button => {
        button.onclick = () => {
            cafe.product =
                cafeProducts[Number(button.dataset.product)];

            cafe.temperature = '';
            cafe.size = null;
            cafe.options = [];

            navigateCafe('temperature');
        };
    });

    $('cafeCartButton').onclick = () => {
        navigateCafe('cart');
    };

    $('feedback').textContent =
        '원하는 음료를 선택해 보세요.';
}

// 온도 선택
function renderCafeTemperature() {
    const product = cafe.product;

    $('step').textContent = '2 / 8 단계';
    $('bar').style.width = '25%';

    $('stage').innerHTML = `
        <h2>온도를 선택해 주세요</h2>
        <p>${product.name}을(를) 어떤 온도로 드시겠어요?</p>

        <div class="choices">
            ${product.temperatures.map(t => `
                <button data-temperature="${t}">
                    ${t === 'HOT' ? '🔥 따뜻하게 (HOT)' : '🧊 차갑게 (ICE)'}
                </button>
            `).join('')}
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-temperature]').forEach(button => {
        button.onclick = () => {
            cafe.temperature = button.dataset.temperature;
            navigateCafe('size');
        };
    });
}

// 크기 선택
function renderCafeSize() {
    const product = cafe.product;

    $('step').textContent = '3 / 8 단계';
    $('bar').style.width = '37.5%';

    $('stage').innerHTML = `
        <h2>크기를 선택해 주세요</h2>
        <p>원하는 음료 크기를 선택해 보세요.</p>

        <div class="choices">
            ${product.sizes.map((size, i) => `
                <button data-size="${i}">
                    <strong>${size.name}</strong>
                    <span>
                        ${size.price === 0
                            ? '추가 금액 없음'
                            : '+' + money(size.price)}
                    </span>
                </button>
            `).join('')}
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-size]').forEach(button => {
        button.onclick = () => {
            cafe.size =
                product.sizes[Number(button.dataset.size)];

            cafe.options = [];

            navigateCafe('options');
        };
    });
}

// 추가 옵션
function renderCafeOptions() {
    const product = cafe.product;

    $('step').textContent = '4 / 8 단계';
    $('bar').style.width = '50%';

    $('stage').innerHTML = `
        <h2>추가 옵션을 선택해 주세요</h2>
        <p>필요한 옵션을 선택해 보세요. 선택하지 않아도 됩니다.</p>

        <div class="choices">
            ${product.options.map((option, i) => `
                <button
                    data-option="${i}"
                    class="${cafe.options.includes(option.name) ? 'selected' : ''}"
                >
                    ${cafe.options.includes(option.name) ? '☑' : '□'}
                    ${option.name}
                    ${option.price ? '+' + money(option.price) : ''}
                </button>
            `).join('')}
        </div>

        <button id="cafeNoOptions">
            선택 안 함
        </button>

        <button id="cafeAddCart">
            장바구니에 담기
        </button>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-option]').forEach(button => {
        button.onclick = () => {
            const option =
                product.options[Number(button.dataset.option)];

            if (cafe.options.includes(option.name)) {
                cafe.options = cafe.options.filter(
                    name => name !== option.name
                );
            } else {
                cafe.options.push(option.name);
            }

            renderCafeOptions();
        };
    });

    $('cafeNoOptions').onclick = () => {
        cafe.options = [];
        addCafeCart();
    };

    $('cafeAddCart').onclick = addCafeCart;
}

// 카페 장바구니에 추가
function addCafeCart() {
    cafe.cart.push({
        product: cafe.product,
        temperature: cafe.temperature,
        size: cafe.size,
        options: [...cafe.options],
        quantity: 1
    });

    navigateCafe('cart');
}

// 카페 상품 가격
function cafeItemPrice(item) {
    let price = item.product.price;

    price += item.size.price;

    item.options.forEach(name => {
        const option = item.product.options.find(
            x => x.name === name
        );

        if (option) {
            price += option.price;
        }
    });

    return price;
}

// 카페 장바구니
function renderCafeCart() {
    $('step').textContent = '5 / 8 단계';
    $('bar').style.width = '62.5%';

    if (!cafe.cart.length) {
        $('stage').innerHTML = `
            <h2>장바구니가 비어 있어요</h2>
            <p>음료를 먼저 선택해 주세요.</p>

            <button id="cafeGoMenu">메뉴 선택하기</button>
        `;

        addBackButton(cafeHistory.length > 0);

        $('cafeGoMenu').onclick = () => {
            navigateCafe('menu');
        };

        return;
    }

    let total = 0;

    $('stage').innerHTML = `
        <h2>장바구니를 확인해 주세요</h2>
        <p>선택한 음료와 수량을 확인해 보세요.</p>

        <div class="cart-list">
            ${cafe.cart.map((item, i) => {
                const price = cafeItemPrice(item);
                total += price * item.quantity;

                return `
                    <div class="cart-item">
                        <strong>
                            ${item.product.emoji}
                            ${item.product.name}
                        </strong>

                        <p>
                            ${item.temperature} /
                            ${item.size.name}
                        </p>

                        <p>
                            옵션:
                            ${item.options.length
                                ? item.options.join(', ')
                                : '없음'}
                        </p>

                        <p>${money(price)} × ${item.quantity}</p>

                        <div class="cart-controls">
                            <button data-minus="${i}">−</button>
                            <span>${item.quantity}</span>
                            <button data-plus="${i}">+</button>
                            <button data-remove="${i}">삭제</button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>

        <h3>총 금액: ${money(total)}</h3>

        <button id="cafeMore">
            음료 더 담기
        </button>

        <button id="cafeNext">
            주문하기
        </button>
    `;

    addBackButton(cafeHistory.length > 0);

    document.querySelectorAll('[data-minus]').forEach(button => {
        button.onclick = () => {
            const i = Number(button.dataset.minus);

            if (cafe.cart[i].quantity > 1) {
                cafe.cart[i].quantity--;
            }

            renderCafeCart();
        };
    });

    document.querySelectorAll('[data-plus]').forEach(button => {
        button.onclick = () => {
            const i = Number(button.dataset.plus);

            cafe.cart[i].quantity++;

            renderCafeCart();
        };
    });

    document.querySelectorAll('[data-remove]').forEach(button => {
        button.onclick = () => {
            cafe.cart.splice(
                Number(button.dataset.remove),
                1
            );

            renderCafeCart();
        };
    });

    $('cafeMore').onclick = () => {
        navigateCafe('menu');
    };

    $('cafeNext').onclick = () => {
        navigateCafe('orderType');
    };
}

// 주문 방식
function renderCafeOrderType() {
    $('step').textContent = '6 / 8 단계';
    $('bar').style.width = '75%';

    $('stage').innerHTML = `
        <h2>매장 또는 포장을 선택해 주세요</h2>
        <p>어디에서 드실 건가요?</p>

        <div class="choices">
            <button data-order="매장">🏠 매장에서 먹기</button>
            <button data-order="포장">🛍 포장하기</button>
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-order]').forEach(button => {
        button.onclick = () => {
            cafe.orderType = button.dataset.order;
            navigateCafe('confirm');
        };
    });
}

// 주문 확인
function renderCafeConfirm() {
    const total = cafe.cart.reduce(
        (sum, item) =>
            sum + cafeItemPrice(item) * item.quantity,
        0
    );

    $('step').textContent = '7 / 8 단계';
    $('bar').style.width = '87.5%';

    $('stage').innerHTML = `
        <h2>주문 내용을 확인해 주세요</h2>
        <p>선택한 주문이 맞는지 확인해 보세요.</p>

        <div class="hospital-confirm">
            ${cafe.cart.map(item => `
                <p>
                    ${item.product.name}
                    (${item.temperature})
                    × ${item.quantity}
                </p>
            `).join('')}

            <p>주문 방식: ${cafe.orderType}</p>

            <h3>총 금액: ${money(total)}</h3>
        </div>

        <button id="cafeEdit">주문 수정</button>
        <button id="cafePay">결제하기</button>
    `;

    addBackButton(true);

    $('cafeEdit').onclick = () => {
        navigateCafe('cart');
    };

    $('cafePay').onclick = () => {
        navigateCafe('payment');
    };
}

// 카페 결제
function renderCafePayment() {
    $('step').textContent = '8 / 8 단계';
    $('bar').style.width = '100%';

    $('stage').innerHTML = `
        <h2>결제 방법을 선택해 주세요</h2>
        <p>원하는 결제 방법을 선택해 보세요.</p>

        <div class="choices">
            <button data-payment="신용카드">💳 신용카드</button>
            <button data-payment="간편결제">📱 간편결제</button>
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-payment]').forEach(button => {
        button.onclick = () => {
            finishCafe(button.dataset.payment);
        };
    });
}

// 카페 완료
function finishCafe(payment) {
    const total = cafe.cart.reduce(
        (sum, item) =>
            sum + cafeItemPrice(item) * item.quantity,
        0
    );

    const orderAnswers = cafe.cart.map(item =>
        `${item.product.name} ${item.temperature} ${item.size.name} ${item.quantity}개`
    );

    orderAnswers.push(cafe.orderType);
    orderAnswers.push(payment);

    save({
        id: 'cafe',
        name: '카페',
        title: '카페에서 음료 주문하기',
        score: 100,
        answers: orderAnswers,
        total: total,
        date: new Date().toISOString()
    });

    showResult(
        '카페 주문 연습을 완료했어요.',
        '카페'
    );
}

// =================================
// 식당
// =================================

// 식당 화면 연결
function renderRestaurantScreen() {
    const screens = {
        menu: renderRestaurantMenu,
        options: renderRestaurantOptions,
        cart: renderRestaurantCart,
        orderType: renderRestaurantOrderType,
        confirm: renderRestaurantConfirm,
        payment: renderRestaurantPayment
    };

    const renderFunction = screens[restaurant.screen];

    if (renderFunction) {
        renderFunction();
    }
}

// 식당 메뉴
function renderRestaurantMenu() {
    $('step').textContent = '1 / 6 단계';
    $('bar').style.width = '16.6%';

    $('stage').innerHTML = `
        <h2>음식을 골라 주세요</h2>
        <p>먹고 싶은 메뉴를 선택해 보세요.</p>

        <div class="choices">
            ${restaurantProducts.map((p, i) => `
                <button
                    class="product-card"
                    data-food="${i}"
                >
                    <span style="font-size:35px">${p.emoji}</span>
                    <strong>${p.name}</strong>
                    <span>${money(p.price)}</span>
                </button>
            `).join('')}
        </div>

        <button id="restaurantCartButton">
            🛒 장바구니 보기 (${restaurant.cart.length})
        </button>
    `;

    addBackButton(restaurantHistory.length > 0);

    document.querySelectorAll('[data-food]').forEach(button => {
        button.onclick = () => {
            restaurant.product =
                restaurantProducts[Number(button.dataset.food)];

            restaurant.options = [];

            navigateRestaurant('options');
        };
    });

    $('restaurantCartButton').onclick = () => {
        navigateRestaurant('cart');
    };
}

// 식당 옵션
function renderRestaurantOptions() {
    const product = restaurant.product;

    $('step').textContent = '2 / 6 단계';
    $('bar').style.width = '33.3%';

    $('stage').innerHTML = `
        <h2>추가 옵션을 선택해 주세요</h2>
        <p>${product.name}의 추가 옵션을 선택해 보세요.</p>

        <div class="choices">
            ${product.options.map((option, i) => `
                <button
                    data-food-option="${i}"
                    class="${restaurant.options.includes(option.name) ? 'selected' : ''}"
                >
                    ${restaurant.options.includes(option.name) ? '☑' : '□'}
                    ${option.name}
                    ${option.price ? '+' + money(option.price) : ''}
                </button>
            `).join('')}
        </div>

        <button id="restaurantNoOptions">
            선택 안 함
        </button>

        <button id="restaurantAddCart">
            장바구니에 담기
        </button>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-food-option]').forEach(button => {
        button.onclick = () => {
            const option =
                product.options[Number(button.dataset.foodOption)];

            if (restaurant.options.includes(option.name)) {
                restaurant.options =
                    restaurant.options.filter(
                        name => name !== option.name
                    );
            } else {
                restaurant.options.push(option.name);
            }

            renderRestaurantOptions();
        };
    });

    $('restaurantNoOptions').onclick = () => {
        restaurant.options = [];
        addRestaurantCart();
    };

    $('restaurantAddCart').onclick = addRestaurantCart;
}

// 식당 장바구니 추가
function addRestaurantCart() {
    restaurant.cart.push({
        product: restaurant.product,
        options: [...restaurant.options],
        quantity: 1
    });

    navigateRestaurant('cart');
}

// 식당 상품 가격
function restaurantItemPrice(item) {
    let price = item.product.price;

    item.options.forEach(name => {
        const option = item.product.options.find(
            x => x.name === name
        );

        if (option) {
            price += option.price;
        }
    });

    return price;
}

// 식당 장바구니
function renderRestaurantCart() {
    $('step').textContent = '3 / 6 단계';
    $('bar').style.width = '50%';

    if (!restaurant.cart.length) {
        $('stage').innerHTML = `
            <h2>장바구니가 비어 있어요</h2>
            <p>음식을 먼저 선택해 주세요.</p>

            <button id="restaurantGoMenu">
                메뉴 선택하기
            </button>
        `;

        addBackButton(restaurantHistory.length > 0);

        $('restaurantGoMenu').onclick = () => {
            navigateRestaurant('menu');
        };

        return;
    }

    let total = 0;

    $('stage').innerHTML = `
        <h2>장바구니를 확인해 주세요</h2>
        <p>선택한 음식과 수량을 확인해 보세요.</p>

        <div class="cart-list">
            ${restaurant.cart.map((item, i) => {
                const price = restaurantItemPrice(item);
                total += price * item.quantity;

                return `
                    <div class="cart-item">
                        <strong>
                            ${item.product.emoji}
                            ${item.product.name}
                        </strong>

                        <p>
                            옵션:
                            ${item.options.length
                                ? item.options.join(', ')
                                : '없음'}
                        </p>

                        <p>${money(price)} × ${item.quantity}</p>

                        <div class="cart-controls">
                            <button data-food-minus="${i}">−</button>
                            <span>${item.quantity}</span>
                            <button data-food-plus="${i}">+</button>
                            <button data-food-remove="${i}">삭제</button>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>

        <h3>총 금액: ${money(total)}</h3>

        <button id="restaurantMore">
            음식 더 담기
        </button>

        <button id="restaurantNext">
            주문하기
        </button>
    `;

    addBackButton(restaurantHistory.length > 0);

    document.querySelectorAll('[data-food-minus]').forEach(button => {
        button.onclick = () => {
            const i = Number(button.dataset.foodMinus);

            if (restaurant.cart[i].quantity > 1) {
                restaurant.cart[i].quantity--;
            }

            renderRestaurantCart();
        };
    });

    document.querySelectorAll('[data-food-plus]').forEach(button => {
        button.onclick = () => {
            restaurant.cart[Number(button.dataset.foodPlus)].quantity++;

            renderRestaurantCart();
        };
    });

    document.querySelectorAll('[data-food-remove]').forEach(button => {
        button.onclick = () => {
            restaurant.cart.splice(
                Number(button.dataset.foodRemove),
                1
            );

            renderRestaurantCart();
        };
    });

    $('restaurantMore').onclick = () => {
        navigateRestaurant('menu');
    };

    $('restaurantNext').onclick = () => {
        navigateRestaurant('orderType');
    };
}

// 식당 주문 방식
function renderRestaurantOrderType() {
    $('step').textContent = '4 / 6 단계';
    $('bar').style.width = '66.6%';

    $('stage').innerHTML = `
        <h2>매장 또는 포장을 선택해 주세요</h2>
        <p>어디에서 드실 건가요?</p>

        <div class="choices">
            <button data-food-order="매장">🏠 매장에서 먹기</button>
            <button data-food-order="포장">🛍 포장하기</button>
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-food-order]').forEach(button => {
        button.onclick = () => {
            restaurant.orderType = button.dataset.foodOrder;
            navigateRestaurant('confirm');
        };
    });
}

// 식당 주문 확인
function renderRestaurantConfirm() {
    const total = restaurant.cart.reduce(
        (sum, item) =>
            sum + restaurantItemPrice(item) * item.quantity,
        0
    );

    $('step').textContent = '5 / 6 단계';
    $('bar').style.width = '83.3%';

    $('stage').innerHTML = `
        <h2>주문 내용을 확인해 주세요</h2>
        <p>선택한 음식과 금액을 확인해 보세요.</p>

        <div class="hospital-confirm">
            ${restaurant.cart.map(item => `
                <p>
                    ${item.product.name}
                    × ${item.quantity}
                </p>
            `).join('')}

            <p>주문 방식: ${restaurant.orderType}</p>

            <h3>총 금액: ${money(total)}</h3>
        </div>

        <button id="restaurantEdit">주문 수정</button>
        <button id="restaurantPay">결제하기</button>
    `;

    addBackButton(true);

    $('restaurantEdit').onclick = () => {
        navigateRestaurant('cart');
    };

    $('restaurantPay').onclick = () => {
        navigateRestaurant('payment');
    };
}

// 식당 결제
function renderRestaurantPayment() {
    $('step').textContent = '6 / 6 단계';
    $('bar').style.width = '100%';

    $('stage').innerHTML = `
        <h2>결제 방법을 선택해 주세요</h2>
        <p>원하는 결제 방법을 선택해 보세요.</p>

        <div class="choices">
            <button data-food-payment="카드 결제">💳 카드 결제</button>
            <button data-food-payment="간편 결제">📱 간편 결제</button>
        </div>
    `;

    addBackButton(true);

    document.querySelectorAll('[data-food-payment]').forEach(button => {
        button.onclick = () => {
            finishRestaurant(button.dataset.foodPayment);
        };
    });
}

// 식당 완료
function finishRestaurant(payment) {
    const total = restaurant.cart.reduce(
        (sum, item) =>
            sum + restaurantItemPrice(item) * item.quantity,
        0
    );

    const orderAnswers = restaurant.cart.map(item =>
        `${item.product.name} ${item.quantity}개`
    );

    orderAnswers.push(restaurant.orderType);
    orderAnswers.push(payment);

    save({
        id: 'restaurant',
        name: '식당',
        title: '식당에서 음식 주문하기',
        score: 100,
        answers: orderAnswers,
        total: total,
        date: new Date().toISOString()
    });

    showResult(
        '식당 주문 연습을 완료했어요.',
        '식당'
    );
}

// =================================
// 병원
// =================================

function renderHospital() {
    const s = current.steps[index];

    updateProgress(index + 1, current.steps.length);

    // 이름 입력
    if (index === 3) {
        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <input
                type="text"
                id="hospitalName"
                placeholder="이름을 입력해 주세요"
                maxlength="10"
                value="${escapeHTML(hospital.name)}"
            >

            <button id="hospitalNext">다음</button>
        `;

        addBackButton(true);

        $('hospitalNext').onclick = () => {
            const name = $('hospitalName').value.trim();

            if (!name) {
                $('feedback').textContent =
                    '이름을 입력해 주세요.';
                return;
            }

            saveHospitalHistory();

            hospital.name = name;
            answers.push(name);

            index++;
            renderHospital();
        };

        return;
    }

    // 접수 내용 확인
    if (index === 4) {
        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <div class="hospital-confirm">
                <p>👤 이름: ${escapeHTML(hospital.name)}</p>
                <p>🩺 진료 과목: ${escapeHTML(answers[1])}</p>
                <p>📋 방문 유형: ${escapeHTML(answers[2])}</p>
            </div>

            <button id="hospitalConfirm">접수하기</button>
        `;

        addBackButton(true);

        $('hospitalConfirm').onclick = () => {
            saveHospitalHistory();

            answers.push('접수하기');

            index++;
            renderHospital();
        };

        return;
    }

    const options = s[2] || [];

    let items = [];

    if (index === 1) {
        items = hospitalData.departments;
    } else if (index === 2) {
        items = hospitalData.visitTypes;
    } else if (index === 6) {
        items = hospitalData.payments;
    }

    $('stage').innerHTML = `
        <h2>${s[0]}</h2>
        <p>${s[1]}</p>

        <div class="choices hospital-choices">
            ${options.map((v, i) => {
                const item = items[i];

                return `
                    <button
                        data-hospital-choice="${i}"
                        class="hospital-card"
                    >
                        ${item ? `
                            <span class="hospital-emoji">
                                ${item.emoji}
                            </span>

                            <strong>${item.name}</strong>

                            <small>${item.desc || ''}</small>
                        ` : v}
                    </button>
                `;
            }).join('')}
        </div>
    `;

    addBackButton(index > 0);

    $('feedback').textContent =
        '화면을 천천히 살펴보고 선택해 보세요.';

    document.querySelectorAll('[data-hospital-choice]').forEach(button => {
        button.onclick = () => {
            chooseHospital(
                Number(button.dataset.hospitalChoice)
            );
        };
    });
}

// 병원 선택
function chooseHospital(i) {
    const s = current.steps[index];
    const selected = s[2][i];

    saveHospitalHistory();

    answers.push(selected);

    // 첫 화면에서 진료 접수 또는 수납 선택
    if (index === 0) {
        if (selected === '진료 접수') {
            index = 1;
        } else {
            index = 6;
        }
    }

    // 접수 완료 다음 단계
    else if (index === 5) {
        index++;
    }

    // 결제 완료
    else if (index === 7) {
        finish();
        return;
    }

    else {
        index++;
    }

    renderHospital();
}

// =================================
// 기차
// =================================


function renderTrain() {
    const s = current.steps[index];

    updateProgress(index + 1, current.steps.length);

    // 좌석 번호 선택
    if (index === 6) {
        const seats = s[2];

        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <div class="train-seat-info">
                <p>🚆 ${answers[0]}</p>
                <p>💺 ${answers[5]}</p>
            </div>

            <div class="train-seat-map">
                ${seats.map(seat => `
                    <button class="train-seat" data-seat="${seat}">
                        ${seat}
                    </button>
                `).join('')}
            </div>
        `;

        addBackButton(true);

        document.querySelectorAll('[data-seat]').forEach(button => {
            button.onclick = () => {
                answers.push(button.dataset.seat);
                index++;
                renderTrain();
            };
        });

        return;
    }

    // 예매 정보 확인
    if (index === 7) {
        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <div class="hospital-confirm">
                <p>🚆 열차: ${answers[0]}</p>
                <p>📍 출발역: ${answers[1]}</p>
                <p>🏁 도착역: ${answers[2]}</p>
                <p>📅 날짜: ${answers[3]}</p>
                <p>🕒 시간: ${answers[4]}</p>
                <p>💺 좌석 종류: ${answers[5]}</p>
                <p>🪑 좌석 번호: ${answers[6]}</p>
            </div>

            <button id="trainConfirm">예매하기</button>
        `;

        addBackButton(true);

        $('trainConfirm').onclick = () => {
            answers.push('예매하기');
            index++;
            renderTrain();
        };

        return;
    }

    // 날짜 선택
    if (index === 3) {
        const today = new Date();

        const minDate =
            `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <input
                type="date"
                id="trainDate"
                min="${minDate}"
            >

            <button id="trainNext">다음</button>
        `;

        addBackButton(true);

        $('trainNext').onclick = () => {
            const date = $('trainDate').value;

            if (!date) {
                $('feedback').textContent =
                    '탑승 날짜를 선택해 주세요.';
                return;
            }

            answers.push(date);
            index++;
            renderTrain();
        };

        return;
    }

    // 열차 시간표
    if (index === 4) {
        const trains = [
            ["KTX 101", "06:00", "59,800원"],
            ["KTX 105", "07:00", "59,800원"],
            ["KTX 109", "08:00", "59,800원"],
            ["KTX 113", "09:00", "59,800원"],
            ["KTX 117", "10:00", "59,800원"],
            ["KTX 121", "11:00", "59,800원"],
            ["KTX 125", "12:00", "59,800원"]
        ];

        $('stage').innerHTML = `
            <h2>${s[0]}</h2>
            <p>${s[1]}</p>

            <div class="train-list">
                ${trains.map((train, i) => `
                    <button class="train-card" data-train="${i}">
                        <strong>${train[0]}</strong>

                        <div class="train-info">
                            <span class="train-time">${train[1]}</span>
                            <span>${answers[0]}</span>
                            <span>${answers[1]} → ${answers[2]}</span>
                            <span class="train-price">${train[2]}</span>
                        </div>
                    </button>
                `).join('')}
            </div>

            <p class="train-notice">
                ※ 열차 번호와 요금은 연습용 예시입니다.
            </p>
        `;

        addBackButton(true);

        document.querySelectorAll('[data-train]').forEach(button => {
            button.onclick = () => {
                const selected = trains[Number(button.dataset.train)];

                answers.push(selected[1]);
                index++;

                renderTrain();
            };
        });

        return;
    }

    // 일반 선택 화면
    $('stage').innerHTML = `
        <h2>${s[0]}</h2>
        <p>${s[1]}</p>

        <div class="choices">
            ${s[2].map((v, i) => {
                const disabled =
                    index === 2 && v === answers[1];

                return `
                    <button
                        data-train-choice="${i}"
                        ${disabled ? 'disabled' : ''}
                    >
                        ${v}${disabled ? ' (출발역)' : ''}
                    </button>
                `;
            }).join('')}
        </div>
    `;

    addBackButton(index > 0);

    document.querySelectorAll('[data-train-choice]').forEach(button => {
        button.onclick = () => {
            chooseTrain(Number(button.dataset.trainChoice));
        };
    });
}


// 기차 선택

function chooseTrain(i) {
    const s = current.steps[index];
    const selected = s[2][i];

    if (index === 2 && selected === answers[1]) {
        $('feedback').textContent =
            '출발역과 다른 역을 선택해 주세요.';
        return;
    }

    answers.push(selected);

    if (index === 9) {
        finish();
        return;
    }

    index++;
    renderTrain();
}


// =================================
// 일반 선택
// =================================

function render() {
    const s = current.steps[index];

    updateProgress(index + 1, current.steps.length);

    $('stage').innerHTML = `
        <h2>${s[0]}</h2>
        <p>${s[1]}</p>

        <div class="choices">
            ${s[2].map((v, i) => `
                <button data-choice="${i}">
                    ${v}
                </button>
            `).join('')}
        </div>
    `;

    addBackButton(index > 0);

    document.querySelectorAll('[data-choice]').forEach(button => {
        button.onclick = () => {
            choose(Number(button.dataset.choice));
        };
    });
}

function choose(i) {
    const s = current.steps[index];

    answers.push(s[2][i]);

    if (index < current.steps.length - 1) {
        index++;
        render();
    } else {
        finish();
    }
}

// =================================
// 학습 완료 및 결과
// =================================

function finish() {
    save({
        id: current.id,
        name: current.name,
        title: current.title,
        score: 100,
        answers: [...answers],
        date: new Date().toISOString()
    });

    let message = '';

    if (current.id === 'hospital') {
        message = '병원 접수 및 수납 연습을 완료했어요.';
    } else if (current.id === 'train') {
        message = '기차표 예매 연습을 완료했어요.';
    } else {
        message = current.name + ' 연습을 완료했어요.';
    }

    showResult(message, current.name);
}

function showResult(message, name) {
    $('resultText').textContent = message;
    $('score').textContent = '100점';

    const d = read();

    $('reward').textContent =
        `현재 모은 배지 ${d.badges.length}개`;

    $('result').dataset.id =
        current ? current.id : '';

    page('result');
}

// =================================
// 학습 기록
// =================================

function records(target, items) {
    $(target).innerHTML = items.length
        ? items.map(x => `
            <div class="record">
                <b>${escapeHTML(x.name)} · ${escapeHTML(x.title)}</b>
                <br>

                <small>
                    ${new Date(x.date).toLocaleString('ko-KR')}
                    · ${x.score}점
                </small>
            </div>
        `).join('')
        : '<p class="muted">아직 학습 기록이 없습니다.</p>';
}

// 나의 학습
function progress() {
    const d = read();

    const history = d.history || [];
    const badges = d.badges || [];

    const n = history.length;

    const avg = n
        ? Math.round(
            history.reduce((a, x) => a + x.score, 0) / n
        )
        : '-';

    $('count').textContent = n + '회';

    $('avg').textContent =
        avg === '-' ? '-' : avg + '점';

    $('badgesCount').textContent =
        badges.length + '개';

    records('history', history);

    $('badges').innerHTML = badgeDefs.map(b => `
        <div class="badge">
            <div style="font-size:35px">
                ${badges.includes(b[0]) ? b[1] : '🔒'}
            </div>

            <b>${b[2]}</b><br>
            <small>${b[3]}</small>
        </div>
    `).join('');

    // 초기화 버튼 중복 생성 방지
    const oldButton = document.getElementById('resetProgress');

    if (oldButton) {
        oldButton.remove();
    }

    $('history').insertAdjacentHTML('beforebegin', `
        <button
            id="resetProgress"
            style="
                margin:15px 0;
                padding:12px 20px;
                border:none;
                border-radius:10px;
                background:#e8a08a;
                color:white;
                font-size:16px;
                cursor:pointer;
            "
        >
            🗑 학습 기록 초기화
        </button>
    `);

    $('resetProgress').onclick = () => {
        const answer = confirm(
            '모든 학습 기록과 배지를 초기화할까요?'
        );

        if (answer) {
            clearProgress();
            progress();

            alert('학습 기록이 모두 초기화되었습니다.');
        }
    };
}

// =================================
// 보호자 화면
// =================================

function guardian() {
    const d = read();

    const history = d.history || [];

    const historyHTML = history.length
        ? history.map(x => `
            <div class="record">
                <b>${escapeHTML(x.name)} · ${escapeHTML(x.title)}</b>
                <br>

                <small>
                    ${new Date(x.date).toLocaleString('ko-KR')}
                    · ${x.score}점
                </small>
            </div>
        `).join('')
        : '<p class="muted">아직 학습 기록이 없습니다.</p>';

    $('guardianData').innerHTML = `
        <h2>
            완료한 학습 ${history.length}회
            · 배지 ${(d.badges || []).length}개
        </h2>

        <h3>최근 학습 기록</h3>

        ${historyHTML}
    `;
}

// =================================
// 힌트
// =================================

$('hint').onclick = () => {
    if (!current) return;

    // 카페 힌트
    if (current.id === 'cafe') {
        cafe.hints++;

        const hints = {
            menu: '마시고 싶은 음료의 이름을 눌러 보세요.',
            temperature: '따뜻한 음료는 HOT, 차가운 음료는 ICE예요.',
            size: '작게, 보통, 크게 중 원하는 크기를 선택해요.',
            options: '추가 옵션은 선택하지 않아도 주문할 수 있어요.',
            cart: '장바구니에서 수량을 바꾸거나 음료를 삭제할 수 있어요.',
            orderType: '매장 또는 포장 중 하나를 선택해요.',
            confirm: '주문한 음료와 총금액을 확인해 보세요.',
            payment: '원하는 결제 수단을 선택하면 연습이 끝나요.'
        };

        $('feedback').textContent =
            '힌트: ' + hints[cafe.screen];

        return;
    }

    // 식당 힌트
    if (current.id === 'restaurant') {
        restaurant.hints++;

        const hints = {
            menu: '먹고 싶은 음식의 이름과 가격을 확인하고 선택해 보세요.',
            options: '필요한 옵션을 선택해요. 선택하지 않아도 괜찮아요.',
            cart: '장바구니에서 수량을 변경하거나 메뉴를 삭제할 수 있어요.',
            orderType: '매장 식사 또는 포장 중 하나를 선택해요.',
            confirm: '주문한 음식과 수량, 총금액을 확인해 보세요.',
            payment: '원하는 결제 수단을 선택하면 주문이 완료돼요.'
        };

        $('feedback').textContent =
            '힌트: ' + hints[restaurant.screen];

        return;
    }

    // 병원 및 기차 힌트
    $('feedback').textContent =
        '힌트: ' + current.steps[index][3];
};

// =================================
// 음성 안내
// =================================

$('voice').onclick = () => {
    if (!('speechSynthesis' in window)) {
        $('feedback').textContent =
            '이 브라우저는 음성 안내를 지원하지 않아요.';
        return;
    }

    let message = '';

    // 카페 음성 안내
    if (current && current.id === 'cafe') {
        const hints = {
            menu: '마시고 싶은 음료를 선택해 주세요.',
            temperature: '따뜻한 핫 또는 차가운 아이스를 선택해 주세요.',
            size: '원하는 음료 크기를 선택해 주세요.',
            options: '필요한 추가 옵션을 선택해 주세요. 선택하지 않아도 됩니다.',
            cart: '장바구니의 음료와 수량을 확인해 주세요.',
            orderType: '매장 또는 포장을 선택해 주세요.',
            confirm: '주문 내용과 총금액을 확인해 주세요.',
            payment: '결제 수단을 선택해 주세요.'
        };

        message = hints[cafe.screen];
    }

    // 식당 음성 안내
    else if (current && current.id === 'restaurant') {
        const hints = {
            menu: '먹고 싶은 음식을 선택해 주세요.',
            options: '필요한 추가 옵션을 선택해 주세요. 선택하지 않아도 됩니다.',
            cart: '장바구니에서 음식과 수량을 확인해 주세요.',
            orderType: '매장 식사 또는 포장을 선택해 주세요.',
            confirm: '주문 내용과 총금액을 확인해 주세요.',
            payment: '결제 방법을 선택해 주세요.'
        };

        message = hints[restaurant.screen];
    }

    // 병원 및 기차 음성 안내
    else if (current) {
        const s = current.steps[index];

        message = s[0] + '. ' + s[1] + '. ' + s[3];
    }

    speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(message);

    u.lang = 'ko-KR';
    u.rate = 0.88;

    speechSynthesis.speak(u);
};

// =================================
// 메뉴 및 페이지 이동
// =================================

document.querySelectorAll('[data-page]').forEach(button => {
    button.onclick = () => {
        const id = button.dataset.page;

        if (id === 'progress') {
            progress();
        }

        if (id === 'guardian') {
            guardian();
        }

        page(id);
    };
});

// 홈으로 이동
if ($('back')) {
    $('back').onclick = () => {
        current = null;
        page('home');
    };
}

// 다시 연습하기
$('retry').onclick = () => {
    const id = $('result').dataset.id;

    if (id) {
        start(id);
    }
};

// =================================
// 최초 실행
// =================================

home();
progress();
