const TOKEN_KEY = 'hms_access_token';
const USER_KEY = 'hms_user_info';

export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_KEY, token);
    }
  } catch (err) {
    console.error('Failed to save token to storage', err);
  }
};

export const removeToken = () => {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    console.error('Failed to remove token from storage', err);
  }
};

export const getUser = () => {
  try {
    const raw = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setUser = (user) => {
  try {
    if (user) {
      const data = JSON.stringify(user);
      sessionStorage.setItem(USER_KEY, data);
      localStorage.setItem(USER_KEY, data);
    }
  } catch (err) {
    console.error('Failed to save user to storage', err);
  }
};

export const removeUser = () => {
  try {
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_KEY);
  } catch (err) {
    console.error('Failed to remove user from storage', err);
  }
};

export const clearAuth = () => {
  removeToken();
  removeUser();
};
