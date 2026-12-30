// آیدی عددی سودوها (با دستور /id آیدی خودت را بگیر)
export const SUDO_IDS = [];
export const isSudo = (user) => SUDO_IDS.includes(user?.id);
