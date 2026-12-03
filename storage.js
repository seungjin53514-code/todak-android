
const KEY = "todak-progress-v1";

// 학습 기록 불러오기
export function read() {
    try {
        const data = localStorage.getItem(KEY);

        if (data) {
            return JSON.parse(data);
        }

        return {
            history: [],
            badges: []
        };

    } catch {
        return {
            history: [],
            badges: []
        };
    }
}

// 학습 기록 저장하기
export function save(item) {

    // 기존 데이터 불러오기
    const data = read();

    // 새로운 학습 기록 추가
    data.history.unshift(item);

    // 학습한 유형 확인
    const types = new Set(
        data.history.map(x => x.id)
    );

    // 첫 연습 완료 배지
    if (data.history.length >= 1) {
        data.badges.push("first");
    }

    // 3회 연습 완료 배지
    if (data.history.length >= 3) {
        data.badges.push("three");
    }

    // 네 가지 유형 모두 연습 완료 배지
    if (
        ["cafe", "restaurant", "hospital", "train"]
        .every(x => types.has(x))
    ) {
        data.badges.push("all");
    }

    // 중복 배지 제거
    data.badges = [...new Set(data.badges)];

    // 브라우저에 데이터 저장
    localStorage.setItem(
        KEY,
        JSON.stringify(data)
    );

    return data;
    
}
// 모든 학습 기록과 배지 초기화
export function clearProgress() {
    const data = {
        history: [],
        badges: []
    };

    localStorage.setItem(
        KEY,
        JSON.stringify(data)
    );

    return data;
}
