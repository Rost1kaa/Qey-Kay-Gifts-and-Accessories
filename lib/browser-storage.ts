function getStorage(kind: "localStorage" | "sessionStorage") {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window[kind];
  } catch (error) {
    console.error(`Browser storage "${kind}" is unavailable.`, error);
    return null;
  }
}

export function safeLocalStorageGetItem(key: string) {
  const storage = getStorage("localStorage");
  if (!storage) {
    return null;
  }

  try {
    return storage.getItem(key);
  } catch (error) {
    console.error(`Failed to read localStorage key "${key}".`, error);
    return null;
  }
}

export function safeLocalStorageSetItem(key: string, value: string) {
  const storage = getStorage("localStorage");
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to write localStorage key "${key}".`, error);
    return false;
  }
}

export function safeLocalStorageRemoveItem(key: string) {
  const storage = getStorage("localStorage");
  if (!storage) {
    return false;
  }

  try {
    storage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Failed to remove localStorage key "${key}".`, error);
    return false;
  }
}

export function safeLocalStorageKeys() {
  const storage = getStorage("localStorage");
  if (!storage) {
    return [] as string[];
  }

  try {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key) {
        keys.push(key);
      }
    }
    return keys;
  } catch (error) {
    console.error("Failed to enumerate localStorage keys.", error);
    return [];
  }
}

export function safeSessionStorageGetItem(key: string) {
  const storage = getStorage("sessionStorage");
  if (!storage) {
    return null;
  }

  try {
    return storage.getItem(key);
  } catch (error) {
    console.error(`Failed to read sessionStorage key "${key}".`, error);
    return null;
  }
}

export function safeSessionStorageSetItem(key: string, value: string) {
  const storage = getStorage("sessionStorage");
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Failed to write sessionStorage key "${key}".`, error);
    return false;
  }
}

export function safeSessionStorageRemoveItem(key: string) {
  const storage = getStorage("sessionStorage");
  if (!storage) {
    return false;
  }

  try {
    storage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Failed to remove sessionStorage key "${key}".`, error);
    return false;
  }
}
