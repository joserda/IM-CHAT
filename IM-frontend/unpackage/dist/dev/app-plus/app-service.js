if (typeof Promise !== "undefined" && !Promise.prototype.finally) {
  Promise.prototype.finally = function(callback) {
    const promise = this.constructor;
    return this.then(
      (value) => promise.resolve(callback()).then(() => value),
      (reason) => promise.resolve(callback()).then(() => {
        throw reason;
      })
    );
  };
}
;
if (typeof uni !== "undefined" && uni && uni.requireGlobal) {
  const global2 = uni.requireGlobal();
  ArrayBuffer = global2.ArrayBuffer;
  Int8Array = global2.Int8Array;
  Uint8Array = global2.Uint8Array;
  Uint8ClampedArray = global2.Uint8ClampedArray;
  Int16Array = global2.Int16Array;
  Uint16Array = global2.Uint16Array;
  Int32Array = global2.Int32Array;
  Uint32Array = global2.Uint32Array;
  Float32Array = global2.Float32Array;
  Float64Array = global2.Float64Array;
  BigInt64Array = global2.BigInt64Array;
  BigUint64Array = global2.BigUint64Array;
}
;
if (uni.restoreGlobal) {
  uni.restoreGlobal(Vue, weex, plus, setTimeout, clearTimeout, setInterval, clearInterval);
}
(function(vue) {
  "use strict";
  function formatAppLog(type, filename, ...args) {
    if (uni.__log__) {
      uni.__log__(type, filename, ...args);
    } else {
      console[type].apply(console, [...args, filename]);
    }
  }
  var isVue2 = false;
  function set(target, key, val) {
    if (Array.isArray(target)) {
      target.length = Math.max(target.length, key);
      target.splice(key, 1, val);
      return val;
    }
    target[key] = val;
    return val;
  }
  function del(target, key) {
    if (Array.isArray(target)) {
      target.splice(key, 1);
      return;
    }
    delete target[key];
  }
  function getDevtoolsGlobalHook() {
    return getTarget().__VUE_DEVTOOLS_GLOBAL_HOOK__;
  }
  function getTarget() {
    return typeof navigator !== "undefined" && typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {};
  }
  const isProxyAvailable = typeof Proxy === "function";
  const HOOK_SETUP = "devtools-plugin:setup";
  const HOOK_PLUGIN_SETTINGS_SET = "plugin:settings:set";
  let supported;
  let perf;
  function isPerformanceSupported() {
    var _a;
    if (supported !== void 0) {
      return supported;
    }
    if (typeof window !== "undefined" && window.performance) {
      supported = true;
      perf = window.performance;
    } else if (typeof global !== "undefined" && ((_a = global.perf_hooks) === null || _a === void 0 ? void 0 : _a.performance)) {
      supported = true;
      perf = global.perf_hooks.performance;
    } else {
      supported = false;
    }
    return supported;
  }
  function now() {
    return isPerformanceSupported() ? perf.now() : Date.now();
  }
  class ApiProxy {
    constructor(plugin, hook) {
      this.target = null;
      this.targetQueue = [];
      this.onQueue = [];
      this.plugin = plugin;
      this.hook = hook;
      const defaultSettings = {};
      if (plugin.settings) {
        for (const id in plugin.settings) {
          const item = plugin.settings[id];
          defaultSettings[id] = item.defaultValue;
        }
      }
      const localSettingsSaveId = `__vue-devtools-plugin-settings__${plugin.id}`;
      let currentSettings = Object.assign({}, defaultSettings);
      try {
        const raw = localStorage.getItem(localSettingsSaveId);
        const data = JSON.parse(raw);
        Object.assign(currentSettings, data);
      } catch (e) {
      }
      this.fallbacks = {
        getSettings() {
          return currentSettings;
        },
        setSettings(value) {
          try {
            localStorage.setItem(localSettingsSaveId, JSON.stringify(value));
          } catch (e) {
          }
          currentSettings = value;
        },
        now() {
          return now();
        }
      };
      if (hook) {
        hook.on(HOOK_PLUGIN_SETTINGS_SET, (pluginId, value) => {
          if (pluginId === this.plugin.id) {
            this.fallbacks.setSettings(value);
          }
        });
      }
      this.proxiedOn = new Proxy({}, {
        get: (_target, prop) => {
          if (this.target) {
            return this.target.on[prop];
          } else {
            return (...args) => {
              this.onQueue.push({
                method: prop,
                args
              });
            };
          }
        }
      });
      this.proxiedTarget = new Proxy({}, {
        get: (_target, prop) => {
          if (this.target) {
            return this.target[prop];
          } else if (prop === "on") {
            return this.proxiedOn;
          } else if (Object.keys(this.fallbacks).includes(prop)) {
            return (...args) => {
              this.targetQueue.push({
                method: prop,
                args,
                resolve: () => {
                }
              });
              return this.fallbacks[prop](...args);
            };
          } else {
            return (...args) => {
              return new Promise((resolve) => {
                this.targetQueue.push({
                  method: prop,
                  args,
                  resolve
                });
              });
            };
          }
        }
      });
    }
    async setRealTarget(target) {
      this.target = target;
      for (const item of this.onQueue) {
        this.target.on[item.method](...item.args);
      }
      for (const item of this.targetQueue) {
        item.resolve(await this.target[item.method](...item.args));
      }
    }
  }
  function setupDevtoolsPlugin(pluginDescriptor, setupFn) {
    const descriptor = pluginDescriptor;
    const target = getTarget();
    const hook = getDevtoolsGlobalHook();
    const enableProxy = isProxyAvailable && descriptor.enableEarlyProxy;
    if (hook && (target.__VUE_DEVTOOLS_PLUGIN_API_AVAILABLE__ || !enableProxy)) {
      hook.emit(HOOK_SETUP, pluginDescriptor, setupFn);
    } else {
      const proxy = enableProxy ? new ApiProxy(descriptor, hook) : null;
      const list = target.__VUE_DEVTOOLS_PLUGINS__ = target.__VUE_DEVTOOLS_PLUGINS__ || [];
      list.push({
        pluginDescriptor: descriptor,
        setupFn,
        proxy
      });
      if (proxy)
        setupFn(proxy.proxiedTarget);
    }
  }
  /*!
   * pinia v2.1.7
   * (c) 2023 Eduardo San Martin Morote
   * @license MIT
   */
  let activePinia;
  const setActivePinia = (pinia) => activePinia = pinia;
  const piniaSymbol = Symbol("pinia");
  function isPlainObject(o) {
    return o && typeof o === "object" && Object.prototype.toString.call(o) === "[object Object]" && typeof o.toJSON !== "function";
  }
  var MutationType;
  (function(MutationType2) {
    MutationType2["direct"] = "direct";
    MutationType2["patchObject"] = "patch object";
    MutationType2["patchFunction"] = "patch function";
  })(MutationType || (MutationType = {}));
  const IS_CLIENT = typeof window !== "undefined";
  const USE_DEVTOOLS = IS_CLIENT;
  const _global = /* @__PURE__ */ (() => typeof window === "object" && window.window === window ? window : typeof self === "object" && self.self === self ? self : typeof global === "object" && global.global === global ? global : typeof globalThis === "object" ? globalThis : { HTMLElement: null })();
  function bom(blob, { autoBom = false } = {}) {
    if (autoBom && /^\s*(?:text\/\S*|application\/xml|\S*\/\S*\+xml)\s*;.*charset\s*=\s*utf-8/i.test(blob.type)) {
      return new Blob([String.fromCharCode(65279), blob], { type: blob.type });
    }
    return blob;
  }
  function download(url, name, opts) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.responseType = "blob";
    xhr.onload = function() {
      saveAs(xhr.response, name, opts);
    };
    xhr.onerror = function() {
      console.error("could not download file");
    };
    xhr.send();
  }
  function corsEnabled(url) {
    const xhr = new XMLHttpRequest();
    xhr.open("HEAD", url, false);
    try {
      xhr.send();
    } catch (e) {
    }
    return xhr.status >= 200 && xhr.status <= 299;
  }
  function click(node) {
    try {
      node.dispatchEvent(new MouseEvent("click"));
    } catch (e) {
      const evt = document.createEvent("MouseEvents");
      evt.initMouseEvent("click", true, true, window, 0, 0, 0, 80, 20, false, false, false, false, 0, null);
      node.dispatchEvent(evt);
    }
  }
  const _navigator = typeof navigator === "object" ? navigator : { userAgent: "" };
  const isMacOSWebView = /* @__PURE__ */ (() => /Macintosh/.test(_navigator.userAgent) && /AppleWebKit/.test(_navigator.userAgent) && !/Safari/.test(_navigator.userAgent))();
  const saveAs = !IS_CLIENT ? () => {
  } : (
    // Use download attribute first if possible (#193 Lumia mobile) unless this is a macOS WebView or mini program
    typeof HTMLAnchorElement !== "undefined" && "download" in HTMLAnchorElement.prototype && !isMacOSWebView ? downloadSaveAs : (
      // Use msSaveOrOpenBlob as a second approach
      "msSaveOrOpenBlob" in _navigator ? msSaveAs : (
        // Fallback to using FileReader and a popup
        fileSaverSaveAs
      )
    )
  );
  function downloadSaveAs(blob, name = "download", opts) {
    const a = document.createElement("a");
    a.download = name;
    a.rel = "noopener";
    if (typeof blob === "string") {
      a.href = blob;
      if (a.origin !== location.origin) {
        if (corsEnabled(a.href)) {
          download(blob, name, opts);
        } else {
          a.target = "_blank";
          click(a);
        }
      } else {
        click(a);
      }
    } else {
      a.href = URL.createObjectURL(blob);
      setTimeout(function() {
        URL.revokeObjectURL(a.href);
      }, 4e4);
      setTimeout(function() {
        click(a);
      }, 0);
    }
  }
  function msSaveAs(blob, name = "download", opts) {
    if (typeof blob === "string") {
      if (corsEnabled(blob)) {
        download(blob, name, opts);
      } else {
        const a = document.createElement("a");
        a.href = blob;
        a.target = "_blank";
        setTimeout(function() {
          click(a);
        });
      }
    } else {
      navigator.msSaveOrOpenBlob(bom(blob, opts), name);
    }
  }
  function fileSaverSaveAs(blob, name, opts, popup) {
    popup = popup || open("", "_blank");
    if (popup) {
      popup.document.title = popup.document.body.innerText = "downloading...";
    }
    if (typeof blob === "string")
      return download(blob, name, opts);
    const force = blob.type === "application/octet-stream";
    const isSafari = /constructor/i.test(String(_global.HTMLElement)) || "safari" in _global;
    const isChromeIOS = /CriOS\/[\d]+/.test(navigator.userAgent);
    if ((isChromeIOS || force && isSafari || isMacOSWebView) && typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onloadend = function() {
        let url = reader.result;
        if (typeof url !== "string") {
          popup = null;
          throw new Error("Wrong reader.result type");
        }
        url = isChromeIOS ? url : url.replace(/^data:[^;]*;/, "data:attachment/file;");
        if (popup) {
          popup.location.href = url;
        } else {
          location.assign(url);
        }
        popup = null;
      };
      reader.readAsDataURL(blob);
    } else {
      const url = URL.createObjectURL(blob);
      if (popup)
        popup.location.assign(url);
      else
        location.href = url;
      popup = null;
      setTimeout(function() {
        URL.revokeObjectURL(url);
      }, 4e4);
    }
  }
  function toastMessage(message, type) {
    const piniaMessage = "🍍 " + message;
    if (typeof __VUE_DEVTOOLS_TOAST__ === "function") {
      __VUE_DEVTOOLS_TOAST__(piniaMessage, type);
    } else if (type === "error") {
      console.error(piniaMessage);
    } else if (type === "warn") {
      console.warn(piniaMessage);
    } else {
      console.log(piniaMessage);
    }
  }
  function isPinia(o) {
    return "_a" in o && "install" in o;
  }
  function checkClipboardAccess() {
    if (!("clipboard" in navigator)) {
      toastMessage(`Your browser doesn't support the Clipboard API`, "error");
      return true;
    }
  }
  function checkNotFocusedError(error) {
    if (error instanceof Error && error.message.toLowerCase().includes("document is not focused")) {
      toastMessage('You need to activate the "Emulate a focused page" setting in the "Rendering" panel of devtools.', "warn");
      return true;
    }
    return false;
  }
  async function actionGlobalCopyState(pinia) {
    if (checkClipboardAccess())
      return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(pinia.state.value));
      toastMessage("Global state copied to clipboard.");
    } catch (error) {
      if (checkNotFocusedError(error))
        return;
      toastMessage(`Failed to serialize the state. Check the console for more details.`, "error");
      console.error(error);
    }
  }
  async function actionGlobalPasteState(pinia) {
    if (checkClipboardAccess())
      return;
    try {
      loadStoresState(pinia, JSON.parse(await navigator.clipboard.readText()));
      toastMessage("Global state pasted from clipboard.");
    } catch (error) {
      if (checkNotFocusedError(error))
        return;
      toastMessage(`Failed to deserialize the state from clipboard. Check the console for more details.`, "error");
      console.error(error);
    }
  }
  async function actionGlobalSaveState(pinia) {
    try {
      saveAs(new Blob([JSON.stringify(pinia.state.value)], {
        type: "text/plain;charset=utf-8"
      }), "pinia-state.json");
    } catch (error) {
      toastMessage(`Failed to export the state as JSON. Check the console for more details.`, "error");
      console.error(error);
    }
  }
  let fileInput;
  function getFileOpener() {
    if (!fileInput) {
      fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = ".json";
    }
    function openFile() {
      return new Promise((resolve, reject) => {
        fileInput.onchange = async () => {
          const files = fileInput.files;
          if (!files)
            return resolve(null);
          const file = files.item(0);
          if (!file)
            return resolve(null);
          return resolve({ text: await file.text(), file });
        };
        fileInput.oncancel = () => resolve(null);
        fileInput.onerror = reject;
        fileInput.click();
      });
    }
    return openFile;
  }
  async function actionGlobalOpenStateFile(pinia) {
    try {
      const open2 = getFileOpener();
      const result = await open2();
      if (!result)
        return;
      const { text, file } = result;
      loadStoresState(pinia, JSON.parse(text));
      toastMessage(`Global state imported from "${file.name}".`);
    } catch (error) {
      toastMessage(`Failed to import the state from JSON. Check the console for more details.`, "error");
      console.error(error);
    }
  }
  function loadStoresState(pinia, state) {
    for (const key in state) {
      const storeState = pinia.state.value[key];
      if (storeState) {
        Object.assign(storeState, state[key]);
      } else {
        pinia.state.value[key] = state[key];
      }
    }
  }
  function formatDisplay(display) {
    return {
      _custom: {
        display
      }
    };
  }
  const PINIA_ROOT_LABEL = "🍍 Pinia (root)";
  const PINIA_ROOT_ID = "_root";
  function formatStoreForInspectorTree(store) {
    return isPinia(store) ? {
      id: PINIA_ROOT_ID,
      label: PINIA_ROOT_LABEL
    } : {
      id: store.$id,
      label: store.$id
    };
  }
  function formatStoreForInspectorState(store) {
    if (isPinia(store)) {
      const storeNames = Array.from(store._s.keys());
      const storeMap = store._s;
      const state2 = {
        state: storeNames.map((storeId) => ({
          editable: true,
          key: storeId,
          value: store.state.value[storeId]
        })),
        getters: storeNames.filter((id) => storeMap.get(id)._getters).map((id) => {
          const store2 = storeMap.get(id);
          return {
            editable: false,
            key: id,
            value: store2._getters.reduce((getters, key) => {
              getters[key] = store2[key];
              return getters;
            }, {})
          };
        })
      };
      return state2;
    }
    const state = {
      state: Object.keys(store.$state).map((key) => ({
        editable: true,
        key,
        value: store.$state[key]
      }))
    };
    if (store._getters && store._getters.length) {
      state.getters = store._getters.map((getterName) => ({
        editable: false,
        key: getterName,
        value: store[getterName]
      }));
    }
    if (store._customProperties.size) {
      state.customProperties = Array.from(store._customProperties).map((key) => ({
        editable: true,
        key,
        value: store[key]
      }));
    }
    return state;
  }
  function formatEventData(events) {
    if (!events)
      return {};
    if (Array.isArray(events)) {
      return events.reduce((data, event) => {
        data.keys.push(event.key);
        data.operations.push(event.type);
        data.oldValue[event.key] = event.oldValue;
        data.newValue[event.key] = event.newValue;
        return data;
      }, {
        oldValue: {},
        keys: [],
        operations: [],
        newValue: {}
      });
    } else {
      return {
        operation: formatDisplay(events.type),
        key: formatDisplay(events.key),
        oldValue: events.oldValue,
        newValue: events.newValue
      };
    }
  }
  function formatMutationType(type) {
    switch (type) {
      case MutationType.direct:
        return "mutation";
      case MutationType.patchFunction:
        return "$patch";
      case MutationType.patchObject:
        return "$patch";
      default:
        return "unknown";
    }
  }
  let isTimelineActive = true;
  const componentStateTypes = [];
  const MUTATIONS_LAYER_ID = "pinia:mutations";
  const INSPECTOR_ID = "pinia";
  const { assign: assign$1 } = Object;
  const getStoreType = (id) => "🍍 " + id;
  function registerPiniaDevtools(app, pinia) {
    setupDevtoolsPlugin({
      id: "dev.esm.pinia",
      label: "Pinia 🍍",
      logo: "https://pinia.vuejs.org/logo.svg",
      packageName: "pinia",
      homepage: "https://pinia.vuejs.org",
      componentStateTypes,
      app
    }, (api) => {
      if (typeof api.now !== "function") {
        toastMessage("You seem to be using an outdated version of Vue Devtools. Are you still using the Beta release instead of the stable one? You can find the links at https://devtools.vuejs.org/guide/installation.html.");
      }
      api.addTimelineLayer({
        id: MUTATIONS_LAYER_ID,
        label: `Pinia 🍍`,
        color: 15064968
      });
      api.addInspector({
        id: INSPECTOR_ID,
        label: "Pinia 🍍",
        icon: "storage",
        treeFilterPlaceholder: "Search stores",
        actions: [
          {
            icon: "content_copy",
            action: () => {
              actionGlobalCopyState(pinia);
            },
            tooltip: "Serialize and copy the state"
          },
          {
            icon: "content_paste",
            action: async () => {
              await actionGlobalPasteState(pinia);
              api.sendInspectorTree(INSPECTOR_ID);
              api.sendInspectorState(INSPECTOR_ID);
            },
            tooltip: "Replace the state with the content of your clipboard"
          },
          {
            icon: "save",
            action: () => {
              actionGlobalSaveState(pinia);
            },
            tooltip: "Save the state as a JSON file"
          },
          {
            icon: "folder_open",
            action: async () => {
              await actionGlobalOpenStateFile(pinia);
              api.sendInspectorTree(INSPECTOR_ID);
              api.sendInspectorState(INSPECTOR_ID);
            },
            tooltip: "Import the state from a JSON file"
          }
        ],
        nodeActions: [
          {
            icon: "restore",
            tooltip: 'Reset the state (with "$reset")',
            action: (nodeId) => {
              const store = pinia._s.get(nodeId);
              if (!store) {
                toastMessage(`Cannot reset "${nodeId}" store because it wasn't found.`, "warn");
              } else if (typeof store.$reset !== "function") {
                toastMessage(`Cannot reset "${nodeId}" store because it doesn't have a "$reset" method implemented.`, "warn");
              } else {
                store.$reset();
                toastMessage(`Store "${nodeId}" reset.`);
              }
            }
          }
        ]
      });
      api.on.inspectComponent((payload, ctx) => {
        const proxy = payload.componentInstance && payload.componentInstance.proxy;
        if (proxy && proxy._pStores) {
          const piniaStores = payload.componentInstance.proxy._pStores;
          Object.values(piniaStores).forEach((store) => {
            payload.instanceData.state.push({
              type: getStoreType(store.$id),
              key: "state",
              editable: true,
              value: store._isOptionsAPI ? {
                _custom: {
                  value: vue.toRaw(store.$state),
                  actions: [
                    {
                      icon: "restore",
                      tooltip: "Reset the state of this store",
                      action: () => store.$reset()
                    }
                  ]
                }
              } : (
                // NOTE: workaround to unwrap transferred refs
                Object.keys(store.$state).reduce((state, key) => {
                  state[key] = store.$state[key];
                  return state;
                }, {})
              )
            });
            if (store._getters && store._getters.length) {
              payload.instanceData.state.push({
                type: getStoreType(store.$id),
                key: "getters",
                editable: false,
                value: store._getters.reduce((getters, key) => {
                  try {
                    getters[key] = store[key];
                  } catch (error) {
                    getters[key] = error;
                  }
                  return getters;
                }, {})
              });
            }
          });
        }
      });
      api.on.getInspectorTree((payload) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          let stores = [pinia];
          stores = stores.concat(Array.from(pinia._s.values()));
          payload.rootNodes = (payload.filter ? stores.filter((store) => "$id" in store ? store.$id.toLowerCase().includes(payload.filter.toLowerCase()) : PINIA_ROOT_LABEL.toLowerCase().includes(payload.filter.toLowerCase())) : stores).map(formatStoreForInspectorTree);
        }
      });
      api.on.getInspectorState((payload) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          const inspectedStore = payload.nodeId === PINIA_ROOT_ID ? pinia : pinia._s.get(payload.nodeId);
          if (!inspectedStore) {
            return;
          }
          if (inspectedStore) {
            payload.state = formatStoreForInspectorState(inspectedStore);
          }
        }
      });
      api.on.editInspectorState((payload, ctx) => {
        if (payload.app === app && payload.inspectorId === INSPECTOR_ID) {
          const inspectedStore = payload.nodeId === PINIA_ROOT_ID ? pinia : pinia._s.get(payload.nodeId);
          if (!inspectedStore) {
            return toastMessage(`store "${payload.nodeId}" not found`, "error");
          }
          const { path } = payload;
          if (!isPinia(inspectedStore)) {
            if (path.length !== 1 || !inspectedStore._customProperties.has(path[0]) || path[0] in inspectedStore.$state) {
              path.unshift("$state");
            }
          } else {
            path.unshift("state");
          }
          isTimelineActive = false;
          payload.set(inspectedStore, path, payload.state.value);
          isTimelineActive = true;
        }
      });
      api.on.editComponentState((payload) => {
        if (payload.type.startsWith("🍍")) {
          const storeId = payload.type.replace(/^🍍\s*/, "");
          const store = pinia._s.get(storeId);
          if (!store) {
            return toastMessage(`store "${storeId}" not found`, "error");
          }
          const { path } = payload;
          if (path[0] !== "state") {
            return toastMessage(`Invalid path for store "${storeId}":
${path}
Only state can be modified.`);
          }
          path[0] = "$state";
          isTimelineActive = false;
          payload.set(store, path, payload.state.value);
          isTimelineActive = true;
        }
      });
    });
  }
  function addStoreToDevtools(app, store) {
    if (!componentStateTypes.includes(getStoreType(store.$id))) {
      componentStateTypes.push(getStoreType(store.$id));
    }
    setupDevtoolsPlugin({
      id: "dev.esm.pinia",
      label: "Pinia 🍍",
      logo: "https://pinia.vuejs.org/logo.svg",
      packageName: "pinia",
      homepage: "https://pinia.vuejs.org",
      componentStateTypes,
      app,
      settings: {
        logStoreChanges: {
          label: "Notify about new/deleted stores",
          type: "boolean",
          defaultValue: true
        }
        // useEmojis: {
        //   label: 'Use emojis in messages ⚡️',
        //   type: 'boolean',
        //   defaultValue: true,
        // },
      }
    }, (api) => {
      const now2 = typeof api.now === "function" ? api.now.bind(api) : Date.now;
      store.$onAction(({ after, onError, name, args }) => {
        const groupId = runningActionId++;
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: {
            time: now2(),
            title: "🛫 " + name,
            subtitle: "start",
            data: {
              store: formatDisplay(store.$id),
              action: formatDisplay(name),
              args
            },
            groupId
          }
        });
        after((result) => {
          activeAction = void 0;
          api.addTimelineEvent({
            layerId: MUTATIONS_LAYER_ID,
            event: {
              time: now2(),
              title: "🛬 " + name,
              subtitle: "end",
              data: {
                store: formatDisplay(store.$id),
                action: formatDisplay(name),
                args,
                result
              },
              groupId
            }
          });
        });
        onError((error) => {
          activeAction = void 0;
          api.addTimelineEvent({
            layerId: MUTATIONS_LAYER_ID,
            event: {
              time: now2(),
              logType: "error",
              title: "💥 " + name,
              subtitle: "end",
              data: {
                store: formatDisplay(store.$id),
                action: formatDisplay(name),
                args,
                error
              },
              groupId
            }
          });
        });
      }, true);
      store._customProperties.forEach((name) => {
        vue.watch(() => vue.unref(store[name]), (newValue, oldValue) => {
          api.notifyComponentUpdate();
          api.sendInspectorState(INSPECTOR_ID);
          if (isTimelineActive) {
            api.addTimelineEvent({
              layerId: MUTATIONS_LAYER_ID,
              event: {
                time: now2(),
                title: "Change",
                subtitle: name,
                data: {
                  newValue,
                  oldValue
                },
                groupId: activeAction
              }
            });
          }
        }, { deep: true });
      });
      store.$subscribe(({ events, type }, state) => {
        api.notifyComponentUpdate();
        api.sendInspectorState(INSPECTOR_ID);
        if (!isTimelineActive)
          return;
        const eventData = {
          time: now2(),
          title: formatMutationType(type),
          data: assign$1({ store: formatDisplay(store.$id) }, formatEventData(events)),
          groupId: activeAction
        };
        if (type === MutationType.patchFunction) {
          eventData.subtitle = "⤵️";
        } else if (type === MutationType.patchObject) {
          eventData.subtitle = "🧩";
        } else if (events && !Array.isArray(events)) {
          eventData.subtitle = events.type;
        }
        if (events) {
          eventData.data["rawEvent(s)"] = {
            _custom: {
              display: "DebuggerEvent",
              type: "object",
              tooltip: "raw DebuggerEvent[]",
              value: events
            }
          };
        }
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: eventData
        });
      }, { detached: true, flush: "sync" });
      const hotUpdate = store._hotUpdate;
      store._hotUpdate = vue.markRaw((newStore) => {
        hotUpdate(newStore);
        api.addTimelineEvent({
          layerId: MUTATIONS_LAYER_ID,
          event: {
            time: now2(),
            title: "🔥 " + store.$id,
            subtitle: "HMR update",
            data: {
              store: formatDisplay(store.$id),
              info: formatDisplay(`HMR update`)
            }
          }
        });
        api.notifyComponentUpdate();
        api.sendInspectorTree(INSPECTOR_ID);
        api.sendInspectorState(INSPECTOR_ID);
      });
      const { $dispose } = store;
      store.$dispose = () => {
        $dispose();
        api.notifyComponentUpdate();
        api.sendInspectorTree(INSPECTOR_ID);
        api.sendInspectorState(INSPECTOR_ID);
        api.getSettings().logStoreChanges && toastMessage(`Disposed "${store.$id}" store 🗑`);
      };
      api.notifyComponentUpdate();
      api.sendInspectorTree(INSPECTOR_ID);
      api.sendInspectorState(INSPECTOR_ID);
      api.getSettings().logStoreChanges && toastMessage(`"${store.$id}" store installed 🆕`);
    });
  }
  let runningActionId = 0;
  let activeAction;
  function patchActionForGrouping(store, actionNames, wrapWithProxy) {
    const actions = actionNames.reduce((storeActions, actionName) => {
      storeActions[actionName] = vue.toRaw(store)[actionName];
      return storeActions;
    }, {});
    for (const actionName in actions) {
      store[actionName] = function() {
        const _actionId = runningActionId;
        const trackedStore = wrapWithProxy ? new Proxy(store, {
          get(...args) {
            activeAction = _actionId;
            return Reflect.get(...args);
          },
          set(...args) {
            activeAction = _actionId;
            return Reflect.set(...args);
          }
        }) : store;
        activeAction = _actionId;
        const retValue = actions[actionName].apply(trackedStore, arguments);
        activeAction = void 0;
        return retValue;
      };
    }
  }
  function devtoolsPlugin({ app, store, options }) {
    if (store.$id.startsWith("__hot:")) {
      return;
    }
    store._isOptionsAPI = !!options.state;
    patchActionForGrouping(store, Object.keys(options.actions), store._isOptionsAPI);
    const originalHotUpdate = store._hotUpdate;
    vue.toRaw(store)._hotUpdate = function(newStore) {
      originalHotUpdate.apply(this, arguments);
      patchActionForGrouping(store, Object.keys(newStore._hmrPayload.actions), !!store._isOptionsAPI);
    };
    addStoreToDevtools(
      app,
      // FIXME: is there a way to allow the assignment from Store<Id, S, G, A> to StoreGeneric?
      store
    );
  }
  function createPinia() {
    const scope = vue.effectScope(true);
    const state = scope.run(() => vue.ref({}));
    let _p = [];
    let toBeInstalled = [];
    const pinia = vue.markRaw({
      install(app) {
        setActivePinia(pinia);
        {
          pinia._a = app;
          app.provide(piniaSymbol, pinia);
          app.config.globalProperties.$pinia = pinia;
          if (USE_DEVTOOLS) {
            registerPiniaDevtools(app, pinia);
          }
          toBeInstalled.forEach((plugin) => _p.push(plugin));
          toBeInstalled = [];
        }
      },
      use(plugin) {
        if (!this._a && !isVue2) {
          toBeInstalled.push(plugin);
        } else {
          _p.push(plugin);
        }
        return this;
      },
      _p,
      // it's actually undefined here
      // @ts-expect-error
      _a: null,
      _e: scope,
      _s: /* @__PURE__ */ new Map(),
      state
    });
    if (USE_DEVTOOLS && typeof Proxy !== "undefined") {
      pinia.use(devtoolsPlugin);
    }
    return pinia;
  }
  function patchObject(newState, oldState) {
    for (const key in oldState) {
      const subPatch = oldState[key];
      if (!(key in newState)) {
        continue;
      }
      const targetValue = newState[key];
      if (isPlainObject(targetValue) && isPlainObject(subPatch) && !vue.isRef(subPatch) && !vue.isReactive(subPatch)) {
        newState[key] = patchObject(targetValue, subPatch);
      } else {
        {
          newState[key] = subPatch;
        }
      }
    }
    return newState;
  }
  const noop = () => {
  };
  function addSubscription(subscriptions, callback, detached, onCleanup = noop) {
    subscriptions.push(callback);
    const removeSubscription = () => {
      const idx = subscriptions.indexOf(callback);
      if (idx > -1) {
        subscriptions.splice(idx, 1);
        onCleanup();
      }
    };
    if (!detached && vue.getCurrentScope()) {
      vue.onScopeDispose(removeSubscription);
    }
    return removeSubscription;
  }
  function triggerSubscriptions(subscriptions, ...args) {
    subscriptions.slice().forEach((callback) => {
      callback(...args);
    });
  }
  const fallbackRunWithContext = (fn) => fn();
  function mergeReactiveObjects(target, patchToApply) {
    if (target instanceof Map && patchToApply instanceof Map) {
      patchToApply.forEach((value, key) => target.set(key, value));
    }
    if (target instanceof Set && patchToApply instanceof Set) {
      patchToApply.forEach(target.add, target);
    }
    for (const key in patchToApply) {
      if (!patchToApply.hasOwnProperty(key))
        continue;
      const subPatch = patchToApply[key];
      const targetValue = target[key];
      if (isPlainObject(targetValue) && isPlainObject(subPatch) && target.hasOwnProperty(key) && !vue.isRef(subPatch) && !vue.isReactive(subPatch)) {
        target[key] = mergeReactiveObjects(targetValue, subPatch);
      } else {
        target[key] = subPatch;
      }
    }
    return target;
  }
  const skipHydrateSymbol = Symbol("pinia:skipHydration");
  function shouldHydrate(obj) {
    return !isPlainObject(obj) || !obj.hasOwnProperty(skipHydrateSymbol);
  }
  const { assign } = Object;
  function isComputed(o) {
    return !!(vue.isRef(o) && o.effect);
  }
  function createOptionsStore(id, options, pinia, hot) {
    const { state, actions, getters } = options;
    const initialState = pinia.state.value[id];
    let store;
    function setup() {
      if (!initialState && !hot) {
        {
          pinia.state.value[id] = state ? state() : {};
        }
      }
      const localState = hot ? (
        // use ref() to unwrap refs inside state TODO: check if this is still necessary
        vue.toRefs(vue.ref(state ? state() : {}).value)
      ) : vue.toRefs(pinia.state.value[id]);
      return assign(localState, actions, Object.keys(getters || {}).reduce((computedGetters, name) => {
        if (name in localState) {
          console.warn(`[🍍]: A getter cannot have the same name as another state property. Rename one of them. Found with "${name}" in store "${id}".`);
        }
        computedGetters[name] = vue.markRaw(vue.computed(() => {
          setActivePinia(pinia);
          const store2 = pinia._s.get(id);
          return getters[name].call(store2, store2);
        }));
        return computedGetters;
      }, {}));
    }
    store = createSetupStore(id, setup, options, pinia, hot, true);
    return store;
  }
  function createSetupStore($id, setup, options = {}, pinia, hot, isOptionsStore) {
    let scope;
    const optionsForPlugin = assign({ actions: {} }, options);
    if (!pinia._e.active) {
      throw new Error("Pinia destroyed");
    }
    const $subscribeOptions = {
      deep: true
      // flush: 'post',
    };
    {
      $subscribeOptions.onTrigger = (event) => {
        if (isListening) {
          debuggerEvents = event;
        } else if (isListening == false && !store._hotUpdating) {
          if (Array.isArray(debuggerEvents)) {
            debuggerEvents.push(event);
          } else {
            console.error("🍍 debuggerEvents should be an array. This is most likely an internal Pinia bug.");
          }
        }
      };
    }
    let isListening;
    let isSyncListening;
    let subscriptions = [];
    let actionSubscriptions = [];
    let debuggerEvents;
    const initialState = pinia.state.value[$id];
    if (!isOptionsStore && !initialState && !hot) {
      {
        pinia.state.value[$id] = {};
      }
    }
    const hotState = vue.ref({});
    let activeListener;
    function $patch(partialStateOrMutator) {
      let subscriptionMutation;
      isListening = isSyncListening = false;
      {
        debuggerEvents = [];
      }
      if (typeof partialStateOrMutator === "function") {
        partialStateOrMutator(pinia.state.value[$id]);
        subscriptionMutation = {
          type: MutationType.patchFunction,
          storeId: $id,
          events: debuggerEvents
        };
      } else {
        mergeReactiveObjects(pinia.state.value[$id], partialStateOrMutator);
        subscriptionMutation = {
          type: MutationType.patchObject,
          payload: partialStateOrMutator,
          storeId: $id,
          events: debuggerEvents
        };
      }
      const myListenerId = activeListener = Symbol();
      vue.nextTick().then(() => {
        if (activeListener === myListenerId) {
          isListening = true;
        }
      });
      isSyncListening = true;
      triggerSubscriptions(subscriptions, subscriptionMutation, pinia.state.value[$id]);
    }
    const $reset = isOptionsStore ? function $reset2() {
      const { state } = options;
      const newState = state ? state() : {};
      this.$patch(($state) => {
        assign($state, newState);
      });
    } : (
      /* istanbul ignore next */
      () => {
        throw new Error(`🍍: Store "${$id}" is built using the setup syntax and does not implement $reset().`);
      }
    );
    function $dispose() {
      scope.stop();
      subscriptions = [];
      actionSubscriptions = [];
      pinia._s.delete($id);
    }
    function wrapAction(name, action) {
      return function() {
        setActivePinia(pinia);
        const args = Array.from(arguments);
        const afterCallbackList = [];
        const onErrorCallbackList = [];
        function after(callback) {
          afterCallbackList.push(callback);
        }
        function onError(callback) {
          onErrorCallbackList.push(callback);
        }
        triggerSubscriptions(actionSubscriptions, {
          args,
          name,
          store,
          after,
          onError
        });
        let ret;
        try {
          ret = action.apply(this && this.$id === $id ? this : store, args);
        } catch (error) {
          triggerSubscriptions(onErrorCallbackList, error);
          throw error;
        }
        if (ret instanceof Promise) {
          return ret.then((value) => {
            triggerSubscriptions(afterCallbackList, value);
            return value;
          }).catch((error) => {
            triggerSubscriptions(onErrorCallbackList, error);
            return Promise.reject(error);
          });
        }
        triggerSubscriptions(afterCallbackList, ret);
        return ret;
      };
    }
    const _hmrPayload = /* @__PURE__ */ vue.markRaw({
      actions: {},
      getters: {},
      state: [],
      hotState
    });
    const partialStore = {
      _p: pinia,
      // _s: scope,
      $id,
      $onAction: addSubscription.bind(null, actionSubscriptions),
      $patch,
      $reset,
      $subscribe(callback, options2 = {}) {
        const removeSubscription = addSubscription(subscriptions, callback, options2.detached, () => stopWatcher());
        const stopWatcher = scope.run(() => vue.watch(() => pinia.state.value[$id], (state) => {
          if (options2.flush === "sync" ? isSyncListening : isListening) {
            callback({
              storeId: $id,
              type: MutationType.direct,
              events: debuggerEvents
            }, state);
          }
        }, assign({}, $subscribeOptions, options2)));
        return removeSubscription;
      },
      $dispose
    };
    const store = vue.reactive(assign(
      {
        _hmrPayload,
        _customProperties: vue.markRaw(/* @__PURE__ */ new Set())
        // devtools custom properties
      },
      partialStore
      // must be added later
      // setupStore
    ));
    pinia._s.set($id, store);
    const runWithContext = pinia._a && pinia._a.runWithContext || fallbackRunWithContext;
    const setupStore = runWithContext(() => pinia._e.run(() => (scope = vue.effectScope()).run(setup)));
    for (const key in setupStore) {
      const prop = setupStore[key];
      if (vue.isRef(prop) && !isComputed(prop) || vue.isReactive(prop)) {
        if (hot) {
          set(hotState.value, key, vue.toRef(setupStore, key));
        } else if (!isOptionsStore) {
          if (initialState && shouldHydrate(prop)) {
            if (vue.isRef(prop)) {
              prop.value = initialState[key];
            } else {
              mergeReactiveObjects(prop, initialState[key]);
            }
          }
          {
            pinia.state.value[$id][key] = prop;
          }
        }
        {
          _hmrPayload.state.push(key);
        }
      } else if (typeof prop === "function") {
        const actionValue = hot ? prop : wrapAction(key, prop);
        {
          setupStore[key] = actionValue;
        }
        {
          _hmrPayload.actions[key] = prop;
        }
        optionsForPlugin.actions[key] = prop;
      } else {
        if (isComputed(prop)) {
          _hmrPayload.getters[key] = isOptionsStore ? (
            // @ts-expect-error
            options.getters[key]
          ) : prop;
          if (IS_CLIENT) {
            const getters = setupStore._getters || // @ts-expect-error: same
            (setupStore._getters = vue.markRaw([]));
            getters.push(key);
          }
        }
      }
    }
    {
      assign(store, setupStore);
      assign(vue.toRaw(store), setupStore);
    }
    Object.defineProperty(store, "$state", {
      get: () => hot ? hotState.value : pinia.state.value[$id],
      set: (state) => {
        if (hot) {
          throw new Error("cannot set hotState");
        }
        $patch(($state) => {
          assign($state, state);
        });
      }
    });
    {
      store._hotUpdate = vue.markRaw((newStore) => {
        store._hotUpdating = true;
        newStore._hmrPayload.state.forEach((stateKey) => {
          if (stateKey in store.$state) {
            const newStateTarget = newStore.$state[stateKey];
            const oldStateSource = store.$state[stateKey];
            if (typeof newStateTarget === "object" && isPlainObject(newStateTarget) && isPlainObject(oldStateSource)) {
              patchObject(newStateTarget, oldStateSource);
            } else {
              newStore.$state[stateKey] = oldStateSource;
            }
          }
          set(store, stateKey, vue.toRef(newStore.$state, stateKey));
        });
        Object.keys(store.$state).forEach((stateKey) => {
          if (!(stateKey in newStore.$state)) {
            del(store, stateKey);
          }
        });
        isListening = false;
        isSyncListening = false;
        pinia.state.value[$id] = vue.toRef(newStore._hmrPayload, "hotState");
        isSyncListening = true;
        vue.nextTick().then(() => {
          isListening = true;
        });
        for (const actionName in newStore._hmrPayload.actions) {
          const action = newStore[actionName];
          set(store, actionName, wrapAction(actionName, action));
        }
        for (const getterName in newStore._hmrPayload.getters) {
          const getter = newStore._hmrPayload.getters[getterName];
          const getterValue = isOptionsStore ? (
            // special handling of options api
            vue.computed(() => {
              setActivePinia(pinia);
              return getter.call(store, store);
            })
          ) : getter;
          set(store, getterName, getterValue);
        }
        Object.keys(store._hmrPayload.getters).forEach((key) => {
          if (!(key in newStore._hmrPayload.getters)) {
            del(store, key);
          }
        });
        Object.keys(store._hmrPayload.actions).forEach((key) => {
          if (!(key in newStore._hmrPayload.actions)) {
            del(store, key);
          }
        });
        store._hmrPayload = newStore._hmrPayload;
        store._getters = newStore._getters;
        store._hotUpdating = false;
      });
    }
    if (USE_DEVTOOLS) {
      const nonEnumerable = {
        writable: true,
        configurable: true,
        // avoid warning on devtools trying to display this property
        enumerable: false
      };
      ["_p", "_hmrPayload", "_getters", "_customProperties"].forEach((p) => {
        Object.defineProperty(store, p, assign({ value: store[p] }, nonEnumerable));
      });
    }
    pinia._p.forEach((extender) => {
      if (USE_DEVTOOLS) {
        const extensions = scope.run(() => extender({
          store,
          app: pinia._a,
          pinia,
          options: optionsForPlugin
        }));
        Object.keys(extensions || {}).forEach((key) => store._customProperties.add(key));
        assign(store, extensions);
      } else {
        assign(store, scope.run(() => extender({
          store,
          app: pinia._a,
          pinia,
          options: optionsForPlugin
        })));
      }
    });
    if (store.$state && typeof store.$state === "object" && typeof store.$state.constructor === "function" && !store.$state.constructor.toString().includes("[native code]")) {
      console.warn(`[🍍]: The "state" must be a plain object. It cannot be
	state: () => new MyClass()
Found in store "${store.$id}".`);
    }
    if (initialState && isOptionsStore && options.hydrate) {
      options.hydrate(store.$state, initialState);
    }
    isListening = true;
    isSyncListening = true;
    return store;
  }
  function defineStore(idOrOptions, setup, setupOptions) {
    let id;
    let options;
    const isSetupStore = typeof setup === "function";
    if (typeof idOrOptions === "string") {
      id = idOrOptions;
      options = isSetupStore ? setupOptions : setup;
    } else {
      options = idOrOptions;
      id = idOrOptions.id;
      if (typeof id !== "string") {
        throw new Error(`[🍍]: "defineStore()" must be passed a store id as its first argument.`);
      }
    }
    function useStore(pinia, hot) {
      const hasContext = vue.hasInjectionContext();
      pinia = // in test mode, ignore the argument provided as we can always retrieve a
      // pinia instance with getActivePinia()
      pinia || (hasContext ? vue.inject(piniaSymbol, null) : null);
      if (pinia)
        setActivePinia(pinia);
      if (!activePinia) {
        throw new Error(`[🍍]: "getActivePinia()" was called but there was no active Pinia. Are you trying to use a store before calling "app.use(pinia)"?
See https://pinia.vuejs.org/core-concepts/outside-component-usage.html for help.
This will fail in production.`);
      }
      pinia = activePinia;
      if (!pinia._s.has(id)) {
        if (isSetupStore) {
          createSetupStore(id, setup, options, pinia);
        } else {
          createOptionsStore(id, options, pinia);
        }
        {
          useStore._pinia = pinia;
        }
      }
      const store = pinia._s.get(id);
      if (hot) {
        const hotId = "__hot:" + id;
        const newStore = isSetupStore ? createSetupStore(hotId, setup, options, pinia, true) : createOptionsStore(hotId, assign({}, options), pinia, true);
        hot._hotUpdate(newStore);
        delete pinia.state.value[hotId];
        pinia._s.delete(hotId);
      }
      if (IS_CLIENT) {
        const currentInstance = vue.getCurrentInstance();
        if (currentInstance && currentInstance.proxy && // avoid adding stores that are just built for hot module replacement
        !hot) {
          const vm = currentInstance.proxy;
          const cache = "_pStores" in vm ? vm._pStores : vm._pStores = {};
          cache[id] = store;
        }
      }
      return store;
    }
    useStore.$id = id;
    return useStore;
  }
  const BASE_URL = "http://192.168.249.144:8080/api";
  const baseUrl = BASE_URL;
  let lastLoginTime = 0;
  let isFirstRequest = true;
  const formatPreciseId = (id) => {
    if (typeof id === "string" && !id.includes("e")) {
      return id;
    }
    return JSON.stringify(id).replace(/^"|"$/g, "");
  };
  const processPreciseIdsInResponse = (data) => {
    if (!data)
      return data;
    if (Array.isArray(data)) {
      return data.map((item) => processPreciseIdsInResponse(item));
    }
    if (typeof data === "object") {
      const result = { ...data };
      const idFields = ["id", "userId", "userId1", "userId2", "targetUserId", "friendId", "requestId", "groupId", "senderId", "receiverId"];
      for (const field of idFields) {
        if (result[field] !== void 0) {
          const originalValue = result[field];
          if (typeof originalValue === "number" && String(originalValue) !== String(Number(originalValue))) {
            formatAppLog("warn", "at utils/request.js:88", `响应数据ID精度问题: ${field}=${originalValue}, 转换为字符串后=${String(originalValue)}`);
            result[field] = formatPreciseId(originalValue);
            formatAppLog("log", "at utils/request.js:90", `已修正响应字段 ${field} 值为: ${result[field]}`);
          }
        }
      }
      for (const key in result) {
        if (result[key] && typeof result[key] === "object") {
          result[key] = processPreciseIdsInResponse(result[key]);
        }
      }
      return result;
    }
    return data;
  };
  const request = (options) => {
    return new Promise((resolve, reject) => {
      const userStore = useUserStore();
      const now2 = Date.now();
      if (options.url && options.url.includes("/auth/login")) {
        lastLoginTime = now2;
        isFirstRequest = true;
        formatAppLog("log", "at utils/request.js:121", "记录登录时间:", new Date(lastLoginTime).toLocaleTimeString());
      }
      const executeRequest = () => {
        var _a, _b;
        const header = {
          "Content-Type": ((_a = options.header) == null ? void 0 : _a["Content-Type"]) || ((_b = options.header) == null ? void 0 : _b["content-type"]) || "application/json"
        };
        if (userStore.token) {
          if (options.isUpload) {
            let tokenValue = userStore.token;
            if (tokenValue.startsWith("Bearer ")) {
              tokenValue = tokenValue.substring(7).trim();
            }
            header.Authorization = tokenValue;
          } else {
            header.Authorization = userStore.token;
          }
        } else {
          formatAppLog("log", "at utils/request.js:146", "请求未携带token，用户可能未登录");
        }
        let processedData = options.data;
        if (processedData && typeof processedData === "object") {
          const idFields = ["id", "userId", "targetUserId", "friendId", "requestId"];
          for (const field of idFields) {
            if (processedData[field] !== void 0) {
              const originalValue = processedData[field];
              if (typeof originalValue === "number" && String(originalValue) !== String(Number(originalValue))) {
                formatAppLog("warn", "at utils/request.js:159", `检测到可能的ID精度问题: ${field}=${originalValue}, String=${String(originalValue)}`);
                const preciseValue = JSON.stringify(originalValue).replace(/^"|"$/g, "");
                processedData = {
                  ...processedData,
                  [field]: preciseValue
                };
                formatAppLog("log", "at utils/request.js:166", `已处理${field}为精确字符串: ${preciseValue}`);
              }
            }
          }
        }
        formatAppLog("log", "at utils/request.js:173", "请求信息:", {
          url: BASE_URL + options.url,
          method: options.method || "GET",
          data: processedData
        });
        formatAppLog("log", "at utils/request.js:178", "请求头:", JSON.stringify(header));
        uni.request({
          url: BASE_URL + options.url,
          method: options.method || "GET",
          data: processedData,
          header,
          success: (res) => {
            formatAppLog("log", "at utils/request.js:187", "响应状态码:", res.statusCode);
            formatAppLog("log", "at utils/request.js:188", "响应头:", JSON.stringify(res.header || {}));
            formatAppLog("log", "at utils/request.js:189", "响应数据:", res.data);
            if (res.statusCode === 401) {
              formatAppLog("log", "at utils/request.js:193", "收到401未授权响应，处理登录过期情况", options.url);
              formatAppLog("log", "at utils/request.js:194", "401错误详细信息:", res.data);
              if (options.url === "/users/current" || options.isUserInfo) {
                formatAppLog("log", "at utils/request.js:198", "获取用户信息时遇到401，返回错误但不清除登录状态和跳转");
                reject({ code: 401, message: "获取用户信息失败", details: res.data });
                return;
              }
              handleUnauthorized();
              reject({ code: 401, message: "登录已过期，请重新登录", details: res.data });
              return;
            }
            if (res.statusCode !== 200) {
              formatAppLog("log", "at utils/request.js:210", `收到错误状态码: ${res.statusCode}`, res.data);
              uni.showToast({
                title: "服务器错误，请稍后重试",
                icon: "none"
              });
              reject({ ...res.data, statusCode: res.statusCode });
              return;
            }
            if (res.data.code !== void 0 && res.data.code !== 200) {
              formatAppLog("log", "at utils/request.js:221", `业务状态码不为200: ${res.data.code}`, res.data);
              if (res.data.code === 401) {
                handleUnauthorized();
              } else {
                uni.showToast({
                  title: res.data.msg || res.data.message || "请求失败",
                  icon: "none"
                });
              }
              reject(res.data);
              return;
            }
            if (res.data.code !== void 0) {
              formatAppLog("log", "at utils/request.js:238", "请求成功，返回数据", res.data.data);
              const processedData2 = processPreciseIdsInResponse(res.data.data);
              if (options.url && options.url.includes("/auth/login") && processedData2 && processedData2.user && processedData2.user.id) {
                formatAppLog("log", "at utils/request.js:245", "登录响应用户ID处理:", {
                  原始ID: res.data.data.user.id,
                  处理后ID: processedData2.user.id
                });
              }
              resolve(processedData2);
            } else {
              formatAppLog("log", "at utils/request.js:254", "请求成功，返回数据", res.data);
              const processedData2 = processPreciseIdsInResponse(res.data);
              resolve(processedData2);
            }
          },
          fail: (err) => {
            formatAppLog("error", "at utils/request.js:263", "请求失败", err);
            if (err.errMsg && (err.errMsg.includes("fail") || err.errMsg.includes("abort"))) {
              formatAppLog("error", "at utils/request.js:267", "可能是CORS错误或网络问题:", err.errMsg);
              uni.showToast({
                title: "网络请求失败，请检查网络连接或联系管理员",
                icon: "none",
                duration: 3e3
              });
            } else {
              uni.showToast({
                title: "网络错误，请检查网络连接",
                icon: "none"
              });
            }
            if (options.url && options.url.includes("/auth/login")) {
              formatAppLog("error", "at utils/request.js:283", "登录请求失败，详细信息:", err);
            }
            reject(err);
          }
        });
      };
      const timeSinceLogin = now2 - lastLoginTime;
      if (isFirstRequest && options.url && !options.url.includes("/auth/login") && timeSinceLogin < 2e3) {
        const delayTime = 500;
        formatAppLog("log", "at utils/request.js:302", `登录后首次请求，添加${delayTime}ms延迟确保token生效...`);
        isFirstRequest = false;
        setTimeout(() => {
          formatAppLog("log", "at utils/request.js:306", "延迟结束，开始执行请求...");
          executeRequest();
        }, delayTime);
      } else {
        executeRequest();
      }
    });
  };
  const handleUnauthorized = () => {
    try {
      const userStore = useUserStore();
      if (userStore.token) {
        formatAppLog("log", "at utils/request.js:324", "清除用户登录状态");
        userStore.clearUserInfo();
        uni.showToast({
          title: "登录已过期，请重新登录",
          icon: "none",
          duration: 2e3
        });
        setTimeout(() => {
          uni.reLaunch({
            url: "/pages/login/login"
          });
        }, 2e3);
      }
    } catch (e) {
      formatAppLog("error", "at utils/request.js:341", "处理未授权状态时出错:", e);
      uni.removeStorageSync("token");
      uni.showToast({
        title: "登录已过期，请重新登录",
        icon: "none"
      });
      setTimeout(() => {
        uni.reLaunch({
          url: "/pages/login/login"
        });
      }, 1500);
    }
  };
  const isAuthenticated = () => {
    return !!getTokenFromStorage();
  };
  const ensureAuthenticated = (options = { showToast: true, redirect: true }) => {
    const authenticated = isAuthenticated();
    if (!authenticated && options.showToast) {
      uni.showToast({
        title: "请先登录",
        icon: "none"
      });
    }
    if (!authenticated && options.redirect) {
      uni.navigateTo({
        url: "/pages/login/login"
      });
    }
    return authenticated;
  };
  const getTokenFromStorage = () => {
    const token = uni.getStorageSync("token") || null;
    return token;
  };
  const saveTokenToStorage = (token) => {
    if (token && typeof token === "string") {
      let tokenValue = token.trim();
      if (tokenValue.startsWith("Bearer ")) {
        tokenValue = tokenValue.substring(7).trim();
      }
      uni.setStorageSync("token", tokenValue);
    } else {
      formatAppLog("warn", "at utils/auth.js:59", "尝试保存无效的token:", token);
    }
  };
  const clearTokenFromStorage = () => {
    uni.removeStorageSync("token");
  };
  const AVATAR_CONFIG = {
    // 头像最大尺寸(字节)
    maxSize: 5 * 1024 * 1024,
    // 5MB
    // 允许的文件类型
    allowedTypes: ["jpg", "jpeg", "png", "gif", "webp"],
    // 压缩选项
    compressOptions: {
      quality: 80,
      // 压缩质量
      width: 400,
      // 最大宽度
      height: 400
      // 最大高度
    },
    // 默认头像路径
    defaultUserAvatar: "/static/default-avatar.png",
    defaultGroupAvatar: "/static/default-group.png",
    // 头像上传接口 - 将要修改为OSS直传
    userAvatarUploadUrl: "/avatar/user",
    groupAvatarUploadUrl: "/avatar/group/"
  };
  const OSS_CONFIG = {
    // 区域
    region: "oss-cn-huabei",
    // 访问密钥ID和Secret在后端配置
    accessKeyId: "",
    // 存储桶名称
    bucket: "ibbook-bucket",
    // OSS域名
    domain: "https://ibbook-bucket.oss-cn-huabei.aliyuncs.com",
    // 存储目录
    dir: {
      avatars: "avatars/",
      groupAvatars: "group-avatars/",
      attachments: "attachments/"
    }
  };
  const getFullImageUrl = (url, baseUrl2) => {
    if (!url) {
      formatAppLog("warn", "at config/file-config.js:133", "文件URL为空");
      return "";
    }
    formatAppLog("log", "at config/file-config.js:137", "处理文件URL:", url);
    try {
      if (url.startsWith("http://") || url.startsWith("https://")) {
        formatAppLog("log", "at config/file-config.js:142", "完整URL，直接返回:", url);
        return url;
      }
      if (url.includes(".aliyuncs.com") || url.includes(OSS_CONFIG.bucket) || url.includes("-bucket.oss-")) {
        if (url.includes(OSS_CONFIG.domain)) {
          formatAppLog("log", "at config/file-config.js:153", "已包含OSS域名:", url);
          return url;
        }
        if (url.startsWith(OSS_CONFIG.bucket)) {
          const fullUrl3 = `https://${url}`;
          formatAppLog("log", "at config/file-config.js:160", "添加https前缀:", fullUrl3);
          return fullUrl3;
        }
        const fullUrl2 = url.includes("https://") ? url : `${OSS_CONFIG.domain}/${url.replace(/^\//, "")}`;
        formatAppLog("log", "at config/file-config.js:166", "构建完整OSS URL:", fullUrl2);
        return fullUrl2;
      }
      if (url.startsWith("/static/")) {
        formatAppLog("log", "at config/file-config.js:172", "本地静态资源:", url);
        return url;
      }
      const fullUrl = baseUrl2 + (url.startsWith("/") ? url : "/" + url);
      formatAppLog("log", "at config/file-config.js:178", "拼接相对路径:", fullUrl);
      return fullUrl;
    } catch (error) {
      formatAppLog("error", "at config/file-config.js:181", "处理文件URL时出错:", error, "原始URL:", url);
      return url;
    }
  };
  const login = (loginData) => {
    const { email, password } = loginData;
    return request({
      url: "/auth/login",
      method: "POST",
      data: {
        loginIdentifier: email,
        // 将email作为loginIdentifier字符串
        password
      }
    });
  };
  const register = (username, password, email, nickname) => {
    return request({
      url: "/auth/register",
      method: "POST",
      data: { username, password, email, nickname }
    });
  };
  const getCurrentUser = () => {
    return request({
      url: "/users/current",
      method: "GET"
    });
  };
  const updateAvatar = (file) => {
    if (file && file._isUniAppFile) {
      return new Promise((resolve, reject) => {
        const token = getTokenFromStorage();
        const authHeader = token;
        uni.uploadFile({
          url: baseUrl + "/users/avatar",
          filePath: file.path,
          name: "file",
          header: {
            "Authorization": authHeader
          },
          success: (res) => {
            if (res.statusCode === 200) {
              try {
                const data = JSON.parse(res.data);
                if (data.code === 200 && data.data) {
                  resolve(data.data);
                } else {
                  reject(new Error(data.message || "头像上传失败"));
                }
              } catch (error) {
                reject(new Error("解析响应失败"));
              }
            } else {
              reject(new Error(`上传失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (err) => {
            reject(err);
          }
        });
      });
    } else {
      const formData = new FormData();
      formData.append("file", file);
      return request({
        url: "/avatar/user",
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
    }
  };
  const updatePassword = (oldPassword, newPassword) => {
    return request({
      url: "/users/password",
      method: "PUT",
      data: { oldPassword, newPassword }
    });
  };
  const loginWithCode = (email, code) => {
    return request({
      url: `/auth/login-with-code?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`,
      method: "POST"
    });
  };
  const requestEmailCode = (email) => {
    return request({
      url: "/auth/request-email-code?email=" + email,
      method: "POST"
    });
  };
  const verifyEmailCode = (email, code) => {
    return request({
      url: `/auth/verify-code?email=${encodeURIComponent(email)}&code=${encodeURIComponent(code)}`,
      method: "POST"
    });
  };
  const resetPassword = (email, code, newPassword) => {
    formatAppLog("log", "at api/user.js:150", `发送重置密码请求: email=${email}, code=已提供, newPassword长度=${(newPassword == null ? void 0 : newPassword.length) || 0}`);
    return request({
      url: "/auth/reset-password",
      method: "POST",
      data: { email, code, newPassword }
    }).catch((error) => {
      formatAppLog("error", "at api/user.js:156", "重置密码API错误:", error);
      throw error;
    });
  };
  const logout = () => {
    return request({
      url: "/auth/logout",
      method: "POST"
    });
  };
  const getUserById = (userId) => {
    const preciseId = JSON.stringify(userId).replace(/^"|"$/g, "");
    return request({
      url: `/users/${preciseId}`,
      method: "GET"
    });
  };
  const updateUserInfo = (userInfo2) => {
    return request({
      url: "/users/update",
      method: "PUT",
      data: userInfo2
    });
  };
  const useUserStore = defineStore("user", () => {
    const token = vue.ref("");
    const userInfo2 = vue.ref({});
    const isLoggedIn = vue.ref(false);
    const initFromStorage = () => {
      const storedToken = getTokenFromStorage();
      if (storedToken) {
        token.value = storedToken;
        isLoggedIn.value = true;
        fetchUserInfo().catch((err) => {
          formatAppLog("error", "at pinia/user.js:22", "Failed to fetch user info during initialization:", err);
        });
      }
    };
    const setToken = (newToken) => {
      if (!newToken) {
        formatAppLog("warn", "at pinia/user.js:32", "尝试设置空token");
        return;
      }
      let tokenValue = newToken.trim();
      if (tokenValue.startsWith("Bearer ")) {
        tokenValue = tokenValue.substring(7).trim();
      }
      token.value = tokenValue;
      isLoggedIn.value = true;
      saveTokenToStorage(tokenValue);
    };
    const setUserInfo = (info) => {
      if (info && info.id) {
        const preciseId = formatPreciseId(info.id);
        userInfo2.value = {
          ...info,
          id: preciseId,
          // 存储原始ID的副本，用于调试
          _originalId: info.id
        };
        formatAppLog("log", "at pinia/user.js:59", `用户ID精度处理: 原始ID=${info.id}, 精确ID=${preciseId}`);
      } else {
        userInfo2.value = info;
      }
    };
    const clearUserInfo = () => {
      token.value = "";
      userInfo2.value = {};
      isLoggedIn.value = false;
      clearTokenFromStorage();
    };
    const login$1 = async (loginData) => {
      try {
        const result = await login(loginData);
        formatAppLog("log", "at pinia/user.js:77", "登录API返回结果:", result);
        setToken(result.token);
        if (result.user) {
          const userData = {
            id: result.user.id,
            username: result.user.username,
            nickname: result.user.nickname,
            avatarUrl: result.user.avatarUrl
          };
          if (typeof userData.id === "number" && String(userData.id) !== String(Number(userData.id))) {
            formatAppLog("warn", "at pinia/user.js:95", "登录响应中的用户ID有精度问题:", userData.id, String(userData.id));
          }
          setUserInfo(userData);
        } else {
          formatAppLog("log", "at pinia/user.js:102", "延迟500ms后获取用户信息，确保token在后端生效");
          await new Promise((resolve) => setTimeout(resolve, 500));
          try {
            await fetchUserInfo({ retry: false });
          } catch (error) {
            formatAppLog("warn", "at pinia/user.js:108", "登录后获取用户信息失败，但不影响登录结果", error);
          }
        }
        return result;
      } catch (error) {
        formatAppLog("error", "at pinia/user.js:115", "登录失败:", error);
        throw error;
      }
    };
    const fetchUserInfo = async (options = { retry: true }) => {
      try {
        formatAppLog("log", "at pinia/user.js:123", "开始获取用户信息");
        const userInfoData = await getCurrentUser();
        formatAppLog("log", "at pinia/user.js:125", "获取用户信息成功:", userInfoData);
        setUserInfo(userInfoData);
        return userInfoData;
      } catch (error) {
        formatAppLog("error", "at pinia/user.js:129", "获取用户信息失败:", error);
        if (error.code !== 401 && options.retry && token.value) {
          formatAppLog("log", "at pinia/user.js:133", "尝试重新获取用户信息");
          return new Promise((resolve, reject) => {
            setTimeout(async () => {
              try {
                const retryData = await getCurrentUser();
                setUserInfo(retryData);
                resolve(retryData);
              } catch (retryError) {
                formatAppLog("error", "at pinia/user.js:142", "重试获取用户信息失败:", retryError);
                reject(retryError);
              }
            }, 1e3);
          });
        }
        throw error;
      }
    };
    const logout$1 = async () => {
      try {
        await logout();
        clearUserInfo();
      } catch (error) {
        clearUserInfo();
        throw error;
      }
    };
    return {
      token,
      userInfo: userInfo2,
      isLoggedIn,
      initFromStorage,
      setToken,
      setUserInfo,
      clearUserInfo,
      login: login$1,
      fetchUserInfo,
      logout: logout$1
    };
  });
  const _export_sfc = (sfc, props) => {
    const target = sfc.__vccOpts || sfc;
    for (const [key, val] of props) {
      target[key] = val;
    }
    return target;
  };
  const _sfc_main$m = {
    __name: "login",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const loginType = vue.ref("password");
      const switchLoginType = (type) => {
        loginType.value = type;
      };
      const loginForm = vue.reactive({
        email: "",
        password: "",
        code: "",
        rememberMe: false
      });
      const toggleRememberMe = () => {
        loginForm.rememberMe = !loginForm.rememberMe;
      };
      vue.onMounted(() => {
        try {
          const savedEmail = uni.getStorageSync("rememberedEmail");
          if (savedEmail) {
            loginForm.email = savedEmail;
            loginForm.rememberMe = true;
          }
        } catch (e) {
          formatAppLog("error", "at pages/login/login.vue:144", "获取存储账号失败:", e);
        }
      });
      const resetForm = () => {
        loginForm.password = "";
        loginForm.code = "";
        if (!loginForm.rememberMe) {
          loginForm.email = "";
        }
      };
      vue.watch(loginType, (newType) => {
        if (newType === "password") {
          loginForm.code = "";
        } else {
          loginForm.password = "";
        }
      });
      const loading = vue.ref(false);
      const codeSending = vue.ref(false);
      const countdown = vue.ref(0);
      const validateEmail = (email) => {
        if (!email || email.trim() === "") {
          uni.showToast({
            title: "请输入邮箱地址",
            icon: "none"
          });
          return false;
        }
        return true;
      };
      const sendVerificationCode = async () => {
        if (!loginForm.email) {
          uni.showToast({
            title: "请输入邮箱地址",
            icon: "none"
          });
          return;
        }
        if (!validateEmail(loginForm.email)) {
          uni.showToast({
            title: "请输入正确的邮箱格式",
            icon: "none"
          });
          return;
        }
        if (codeSending.value || countdown.value > 0) {
          return;
        }
        try {
          codeSending.value = true;
          await requestEmailCode(loginForm.email);
          uni.showToast({
            title: "验证码已发送",
            icon: "success"
          });
          countdown.value = 60;
          const timer = setInterval(() => {
            countdown.value--;
            if (countdown.value <= 0) {
              clearInterval(timer);
            }
          }, 1e3);
        } catch (error) {
          uni.showToast({
            title: error.message || "验证码发送失败",
            icon: "none"
          });
        } finally {
          codeSending.value = false;
        }
      };
      const handleLogin = async () => {
        if (!loginForm.email) {
          uni.showToast({
            title: "请输入邮箱地址",
            icon: "none"
          });
          return;
        }
        if (loginType.value === "password") {
          if (!loginForm.password) {
            uni.showToast({
              title: "请输入密码",
              icon: "none"
            });
            return;
          }
        } else {
          if (!loginForm.code) {
            uni.showToast({
              title: "请输入验证码",
              icon: "none"
            });
            return;
          }
        }
        try {
          loading.value = true;
          if (loginForm.rememberMe && loginForm.email) {
            uni.setStorageSync("rememberedEmail", loginForm.email);
          } else {
            uni.removeStorageSync("rememberedEmail");
          }
          let result;
          if (loginType.value === "password") {
            result = await userStore.login({
              email: loginForm.email,
              password: loginForm.password
            });
          } else {
            try {
              result = await loginWithCode(loginForm.email, loginForm.code);
              if (result && result.token) {
                userStore.setToken(result.token);
                if (result.user) {
                  userStore.setUserInfo(result.user);
                } else {
                  await userStore.fetchUserInfo();
                }
              } else {
                throw new Error("验证码登录失败，未获取到授权信息");
              }
            } catch (codeLoginError) {
              formatAppLog("error", "at pages/login/login.vue:310", "验证码登录错误:", codeLoginError);
              throw new Error(codeLoginError.message || "验证码登录失败");
            }
          }
          uni.showToast({
            title: "登录成功",
            icon: "success",
            duration: 1500
          });
          await new Promise((resolve) => setTimeout(resolve, 500));
          resetForm();
          setTimeout(() => {
            uni.switchTab({
              url: "/pages/message-list/message-list",
              success: () => formatAppLog("log", "at pages/login/login.vue:332", "跳转成功"),
              fail: (err) => formatAppLog("error", "at pages/login/login.vue:333", "跳转失败", err)
            });
          }, 500);
        } catch (error) {
          formatAppLog("error", "at pages/login/login.vue:337", "登录失败:", error);
          uni.showToast({
            title: error.message || "登录失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const goToForgotPassword = () => {
        uni.navigateTo({
          url: "/pages/forgot-password/forgot-password"
        });
      };
      const handleSocialLogin = (type) => {
        uni.showToast({
          title: `${type}登录功能开发中`,
          icon: "none"
        });
      };
      const goToRegister = () => {
        uni.navigateTo({
          url: "/pages/register/register"
        });
      };
      const __returned__ = { userStore, loginType, switchLoginType, loginForm, toggleRememberMe, resetForm, loading, codeSending, countdown, validateEmail, sendVerificationCode, handleLogin, goToForgotPassword, handleSocialLogin, goToRegister, ref: vue.ref, reactive: vue.reactive, watch: vue.watch, onMounted: vue.onMounted, get useUserStore() {
        return useUserStore;
      }, get login() {
        return login;
      }, get loginWithCode() {
        return loginWithCode;
      }, get requestEmailCode() {
        return requestEmailCode;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$m(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "login-container" }, [
      vue.createElementVNode("view", { class: "login-header" }, [
        vue.createElementVNode("text", { class: "login-title" }, "登录到 IM Chat")
      ]),
      vue.createCommentVNode(" 登录表单 "),
      vue.createElementVNode("view", { class: "login-form" }, [
        vue.createCommentVNode(" 切换登录方式 "),
        vue.createElementVNode("view", { class: "login-type-switch" }, [
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["switch-item", $setup.loginType === "password" ? "active" : ""]),
              onClick: _cache[0] || (_cache[0] = ($event) => $setup.switchLoginType("password"))
            },
            [
              vue.createElementVNode("text", null, "密码登录")
            ],
            2
            /* CLASS */
          ),
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["switch-item", $setup.loginType === "code" ? "active" : ""]),
              onClick: _cache[1] || (_cache[1] = ($event) => $setup.switchLoginType("code"))
            },
            [
              vue.createElementVNode("text", null, "验证码登录")
            ],
            2
            /* CLASS */
          )
        ]),
        vue.createCommentVNode(" 邮箱输入框 "),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "邮箱地址"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "text",
              class: "form-input",
              placeholder: "请输入你的邮箱或用户名",
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.loginForm.email = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.loginForm.email]
          ])
        ]),
        vue.createCommentVNode(" 密码输入框 - 密码登录模式 "),
        $setup.loginType === "password" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "form-group"
        }, [
          vue.createElementVNode("text", { class: "form-label" }, "密码"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "password",
              class: "form-input",
              placeholder: "请输入密码",
              "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.loginForm.password = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.loginForm.password]
          ]),
          vue.createElementVNode("view", {
            class: "forgot-password",
            onClick: $setup.goToForgotPassword
          }, [
            vue.createElementVNode("text", null, "忘记密码？")
          ])
        ])) : (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 1 },
          [
            vue.createCommentVNode(" 验证码输入框 - 验证码登录模式 "),
            vue.createElementVNode("view", { class: "form-group" }, [
              vue.createElementVNode("text", { class: "form-label" }, "验证码"),
              vue.createElementVNode("view", { class: "code-input-group" }, [
                vue.withDirectives(vue.createElementVNode(
                  "input",
                  {
                    type: "text",
                    class: "form-input code-input",
                    placeholder: "请输入验证码",
                    "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.loginForm.code = $event)
                  },
                  null,
                  512
                  /* NEED_PATCH */
                ), [
                  [vue.vModelText, $setup.loginForm.code]
                ]),
                vue.createElementVNode("button", {
                  class: "send-code-btn",
                  disabled: $setup.codeSending || $setup.countdown > 0,
                  onClick: $setup.sendVerificationCode
                }, [
                  vue.createElementVNode(
                    "text",
                    null,
                    vue.toDisplayString($setup.countdown > 0 ? `${$setup.countdown}s后重试` : "发送验证码"),
                    1
                    /* TEXT */
                  )
                ], 8, ["disabled"])
              ])
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )),
        vue.createCommentVNode(" 记住账号选项 - 仅密码登录模式显示 "),
        $setup.loginType === "password" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 2,
          class: "remember-me",
          onClick: $setup.toggleRememberMe
        }, [
          vue.createElementVNode("checkbox", {
            value: $setup.loginForm.rememberMe,
            checked: $setup.loginForm.rememberMe
          }, null, 8, ["value", "checked"]),
          vue.createElementVNode("text", { class: "remember-text" }, "记住账号")
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 登录按钮 "),
        vue.createElementVNode("button", {
          class: "submit-btn",
          loading: $setup.loading,
          onClick: $setup.handleLogin
        }, "立即登录", 8, ["loading"]),
        vue.createCommentVNode(" 分隔线 "),
        vue.createElementVNode("view", { class: "divider" }, [
          vue.createElementVNode("text", { class: "divider-text" }, "或者")
        ]),
        vue.createCommentVNode(" 社交登录 "),
        vue.createElementVNode("view", { class: "social-login" }, [
          vue.createElementVNode("view", {
            class: "social-icon",
            onClick: _cache[5] || (_cache[5] = ($event) => $setup.handleSocialLogin("email"))
          }, [
            vue.createElementVNode("text", { class: "iconfont icon-email fa-icon" }, "")
          ]),
          vue.createElementVNode("view", {
            class: "social-icon",
            onClick: _cache[6] || (_cache[6] = ($event) => $setup.handleSocialLogin("phone"))
          }, [
            vue.createElementVNode("text", { class: "iconfont icon-phone fa-icon" }, "")
          ])
        ]),
        vue.createCommentVNode(" 注册链接 "),
        vue.createElementVNode("view", { class: "register-link" }, [
          vue.createElementVNode("text", null, "还没有账号？"),
          vue.createElementVNode("view", {
            class: "link",
            onClick: $setup.goToRegister
          }, [
            vue.createElementVNode("text", null, "立即注册")
          ])
        ])
      ])
    ]);
  }
  const PagesLoginLogin = /* @__PURE__ */ _export_sfc(_sfc_main$m, [["render", _sfc_render$m], ["__scopeId", "data-v-e4e4508d"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/login/login.vue"]]);
  const _sfc_main$l = {
    __name: "register",
    setup(__props, { expose: __expose }) {
      __expose();
      const registerForm = vue.reactive({
        email: "",
        verificationCode: "",
        password: "",
        nickname: ""
      });
      const loading = vue.ref(false);
      const countDown = vue.ref(0);
      const sendCode = async () => {
        if (!registerForm.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
          uni.showToast({
            title: "请输入有效的邮箱地址",
            icon: "none"
          });
          return;
        }
        try {
          await requestEmailCode(registerForm.email);
          uni.showToast({
            title: "验证码已发送",
            icon: "success"
          });
          countDown.value = 60;
          const timer = setInterval(() => {
            countDown.value--;
            if (countDown.value <= 0) {
              clearInterval(timer);
            }
          }, 1e3);
        } catch (error) {
          formatAppLog("error", "at pages/register/register.vue:44", "发送验证码失败:", error);
          uni.showToast({
            title: error.message || "发送验证码失败",
            icon: "none"
          });
        }
      };
      const handleRegister = async () => {
        if (!registerForm.email || !registerForm.verificationCode || !registerForm.password) {
          uni.showToast({
            title: "请填写完整注册信息",
            icon: "none"
          });
          return;
        }
        try {
          loading.value = true;
          await register(registerForm);
          uni.showToast({
            title: "注册成功",
            icon: "success"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/register/register.vue:75", "注册失败:", error);
          uni.showToast({
            title: error.message || "注册失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const goToLogin = () => {
        uni.navigateBack();
      };
      const __returned__ = { registerForm, loading, countDown, sendCode, handleRegister, goToLogin, ref: vue.ref, reactive: vue.reactive, get register() {
        return register;
      }, get requestEmailCode() {
        return requestEmailCode;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$l(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "register-container" }, [
      vue.createElementVNode("view", { class: "register-box" }, [
        vue.createElementVNode("view", { class: "register-header" }, [
          vue.createElementVNode("text", { class: "register-title" }, "注册账号")
        ]),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "邮箱地址"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "text",
              class: "form-input",
              placeholder: "yourname@example.com",
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.registerForm.email = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.registerForm.email]
          ])
        ]),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "验证码"),
          vue.createElementVNode("view", { class: "code-input-group" }, [
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "text",
                class: "form-input code-input",
                placeholder: "请输入验证码",
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.registerForm.verificationCode = $event)
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.registerForm.verificationCode]
            ]),
            vue.createElementVNode("button", {
              class: "code-btn",
              disabled: $setup.countDown > 0,
              onClick: $setup.sendCode
            }, vue.toDisplayString($setup.countDown > 0 ? `${$setup.countDown}s` : "获取验证码"), 9, ["disabled"])
          ])
        ]),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "设置密码"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "password",
              class: "form-input",
              placeholder: "请设置登录密码",
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.registerForm.password = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.registerForm.password]
          ])
        ]),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "昵称 (选填)"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "text",
              class: "form-input",
              placeholder: "请输入昵称",
              "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.registerForm.nickname = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.registerForm.nickname]
          ])
        ]),
        vue.createElementVNode("button", {
          class: "submit-btn",
          loading: $setup.loading,
          onClick: $setup.handleRegister
        }, "立即注册", 8, ["loading"]),
        vue.createElementVNode("view", {
          class: "login-link",
          onClick: $setup.goToLogin
        }, " 已有账号？立即登录 ")
      ])
    ]);
  }
  const PagesRegisterRegister = /* @__PURE__ */ _export_sfc(_sfc_main$l, [["render", _sfc_render$l], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/register/register.vue"]]);
  const _sfc_main$k = {
    __name: "forgot-password",
    setup(__props, { expose: __expose }) {
      __expose();
      const currentStep = vue.ref(1);
      const formData = vue.reactive({
        email: "",
        code: "",
        newPassword: "",
        confirmPassword: ""
      });
      const loading = vue.ref(false);
      const codeSending = vue.ref(false);
      const countdown = vue.ref(0);
      const validateEmail = (email) => {
        if (!email || email.trim() === "") {
          uni.showToast({
            title: "请输入邮箱地址",
            icon: "none"
          });
          return false;
        }
        const emailRegex = /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)+$/;
        const isValid = emailRegex.test(email);
        if (!isValid) {
          uni.showToast({
            title: "请输入正确的邮箱格式",
            icon: "none"
          });
          return false;
        }
        return true;
      };
      const validatePassword = () => {
        if (!formData.newPassword) {
          uni.showToast({
            title: "请输入新密码",
            icon: "none"
          });
          return false;
        }
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{6,20}$/;
        if (!passwordRegex.test(formData.newPassword)) {
          uni.showToast({
            title: "密码必须包含大小写字母和数字，长度6-20位",
            icon: "none",
            duration: 3e3
          });
          return false;
        }
        if (formData.newPassword !== formData.confirmPassword) {
          uni.showToast({
            title: "两次密码输入不一致",
            icon: "none"
          });
          return false;
        }
        return true;
      };
      const sendVerificationCode = async () => {
        if (!validateEmail(formData.email)) {
          return;
        }
        if (codeSending.value || countdown.value > 0) {
          return;
        }
        try {
          codeSending.value = true;
          await requestEmailCode(formData.email);
          uni.showToast({
            title: "验证码已发送",
            icon: "success"
          });
          countdown.value = 60;
          const timer = setInterval(() => {
            countdown.value--;
            if (countdown.value <= 0) {
              clearInterval(timer);
            }
          }, 1e3);
        } catch (error) {
          uni.showToast({
            title: error.message || "验证码发送失败",
            icon: "none"
          });
        } finally {
          codeSending.value = false;
        }
      };
      const verifyEmailCode$1 = async () => {
        if (!validateEmail(formData.email)) {
          return;
        }
        if (!formData.code) {
          uni.showToast({
            title: "请输入验证码",
            icon: "none"
          });
          return;
        }
        try {
          loading.value = true;
          await verifyEmailCode(formData.email, formData.code);
          currentStep.value = 2;
        } catch (error) {
          uni.showToast({
            title: error.message || "验证码验证失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const resetPassword$1 = async () => {
        if (!validatePassword()) {
          return;
        }
        try {
          loading.value = true;
          await resetPassword(formData.email, formData.code, formData.newPassword);
          currentStep.value = 3;
        } catch (error) {
          formatAppLog("error", "at pages/forgot-password/forgot-password.vue:287", "重置密码失败:", error);
          uni.showToast({
            title: error.message || "密码重置失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const goToLogin = () => {
        uni.redirectTo({
          url: "/pages/login/login"
        });
      };
      const __returned__ = { currentStep, formData, loading, codeSending, countdown, validateEmail, validatePassword, sendVerificationCode, verifyEmailCode: verifyEmailCode$1, resetPassword: resetPassword$1, goToLogin, ref: vue.ref, reactive: vue.reactive, get requestEmailCode() {
        return requestEmailCode;
      }, get verifyEmailCodeApi() {
        return verifyEmailCode;
      }, get resetPasswordApi() {
        return resetPassword;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$k(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "forgot-container" }, [
      vue.createElementVNode("view", { class: "forgot-header" }, [
        vue.createElementVNode("text", { class: "forgot-title" }, "重置密码"),
        vue.createElementVNode("text", { class: "forgot-subtitle" }, "请输入您的注册邮箱来重置密码")
      ]),
      vue.createCommentVNode(" 重置密码表单 "),
      vue.createElementVNode("view", { class: "forgot-form" }, [
        vue.createCommentVNode(" 步骤指示器 "),
        vue.createElementVNode("view", { class: "steps" }, [
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["step", $setup.currentStep >= 1 ? "active" : ""])
            },
            [
              vue.createElementVNode("text", { class: "step-number" }, "1"),
              vue.createElementVNode("text", { class: "step-text" }, "验证邮箱")
            ],
            2
            /* CLASS */
          ),
          vue.createElementVNode("view", { class: "step-line" }),
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["step", $setup.currentStep >= 2 ? "active" : ""])
            },
            [
              vue.createElementVNode("text", { class: "step-number" }, "2"),
              vue.createElementVNode("text", { class: "step-text" }, "设置新密码")
            ],
            2
            /* CLASS */
          ),
          vue.createElementVNode("view", { class: "step-line" }),
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["step", $setup.currentStep >= 3 ? "active" : ""])
            },
            [
              vue.createElementVNode("text", { class: "step-number" }, "3"),
              vue.createElementVNode("text", { class: "step-text" }, "完成")
            ],
            2
            /* CLASS */
          )
        ]),
        vue.createCommentVNode(" 步骤1：验证邮箱 "),
        $setup.currentStep === 1 ? (vue.openBlock(), vue.createElementBlock("view", { key: 0 }, [
          vue.createCommentVNode(" 邮箱输入框 "),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label" }, "邮箱地址"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "text",
                class: "form-input",
                placeholder: "请输入您的注册邮箱",
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.formData.email = $event)
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.formData.email]
            ])
          ]),
          vue.createCommentVNode(" 验证码输入框 "),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label" }, "验证码"),
            vue.createElementVNode("view", { class: "code-input-group" }, [
              vue.withDirectives(vue.createElementVNode(
                "input",
                {
                  type: "text",
                  class: "form-input code-input",
                  placeholder: "请输入验证码",
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.formData.code = $event)
                },
                null,
                512
                /* NEED_PATCH */
              ), [
                [vue.vModelText, $setup.formData.code]
              ]),
              vue.createElementVNode("button", {
                class: "send-code-btn",
                disabled: $setup.codeSending || $setup.countdown > 0,
                onClick: $setup.sendVerificationCode
              }, [
                vue.createElementVNode(
                  "text",
                  null,
                  vue.toDisplayString($setup.countdown > 0 ? `${$setup.countdown}s后重试` : "发送验证码"),
                  1
                  /* TEXT */
                )
              ], 8, ["disabled"])
            ])
          ]),
          vue.createCommentVNode(" 下一步按钮 "),
          vue.createElementVNode("button", {
            class: "submit-btn",
            loading: $setup.loading,
            onClick: $setup.verifyEmailCode
          }, "验证并继续", 8, ["loading"])
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 步骤2：设置新密码 "),
        $setup.currentStep === 2 ? (vue.openBlock(), vue.createElementBlock("view", { key: 1 }, [
          vue.createCommentVNode(" 新密码输入框 "),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label" }, "新密码"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "password",
                class: "form-input",
                placeholder: "请输入新密码",
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.formData.newPassword = $event)
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.formData.newPassword]
            ])
          ]),
          vue.createCommentVNode(" 确认新密码输入框 "),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label" }, "确认新密码"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "password",
                class: "form-input",
                placeholder: "请再次输入新密码",
                "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.formData.confirmPassword = $event)
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.formData.confirmPassword]
            ])
          ]),
          vue.createCommentVNode(" 密码复杂度提示 "),
          vue.createElementVNode("view", { class: "password-tips" }, [
            vue.createElementVNode("text", { class: "tips-text" }, "密码必须包含大小写字母和数字，长度6-20位")
          ]),
          vue.createCommentVNode(" 提交按钮 "),
          vue.createElementVNode("button", {
            class: "submit-btn",
            loading: $setup.loading,
            onClick: $setup.resetPassword
          }, "重置密码", 8, ["loading"])
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 步骤3：完成 "),
        $setup.currentStep === 3 ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 2,
          class: "success-view"
        }, [
          vue.createElementVNode("view", { class: "success-icon" }, [
            vue.createElementVNode("text", { class: "fa-icon" }, "")
          ]),
          vue.createElementVNode("text", { class: "success-text" }, "密码重置成功"),
          vue.createElementVNode("text", { class: "success-desc" }, "您的密码已经重置，请使用新密码登录"),
          vue.createElementVNode("button", {
            class: "submit-btn",
            onClick: $setup.goToLogin
          }, "返回登录")
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 返回登录 "),
        $setup.currentStep < 3 ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 3,
          class: "back-link"
        }, [
          vue.createElementVNode("text", null, "已有账号？"),
          vue.createElementVNode("view", {
            class: "link",
            onClick: $setup.goToLogin
          }, [
            vue.createElementVNode("text", null, "返回登录")
          ])
        ])) : vue.createCommentVNode("v-if", true)
      ])
    ]);
  }
  const PagesForgotPasswordForgotPassword = /* @__PURE__ */ _export_sfc(_sfc_main$k, [["render", _sfc_render$k], ["__scopeId", "data-v-130d0c0e"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/forgot-password/forgot-password.vue"]]);
  const _sfc_main$j = {
    __name: "change-password",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const formData = vue.reactive({
        oldPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
      const loading = vue.ref(false);
      const validatePassword = () => {
        if (!formData.oldPassword) {
          uni.showToast({
            title: "请输入当前密码",
            icon: "none"
          });
          return false;
        }
        if (!formData.newPassword) {
          uni.showToast({
            title: "请输入新密码",
            icon: "none"
          });
          return false;
        }
        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{6,20}$/;
        if (!passwordRegex.test(formData.newPassword)) {
          uni.showToast({
            title: "密码必须包含大小写字母和数字，长度6-20位",
            icon: "none"
          });
          return false;
        }
        if (formData.newPassword !== formData.confirmPassword) {
          uni.showToast({
            title: "两次密码输入不一致",
            icon: "none"
          });
          return false;
        }
        return true;
      };
      const changePassword = async () => {
        if (!validatePassword()) {
          return;
        }
        try {
          loading.value = true;
          await updatePassword(formData.oldPassword, formData.newPassword);
          uni.showToast({
            title: "密码修改成功",
            icon: "success"
          });
          formData.oldPassword = "";
          formData.newPassword = "";
          formData.confirmPassword = "";
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          uni.showToast({
            title: error.message || "密码修改失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const goToForgotPassword = () => {
        uni.navigateTo({
          url: "/pages/forgot-password/forgot-password"
        });
      };
      const __returned__ = { userStore, formData, loading, validatePassword, changePassword, goToForgotPassword, ref: vue.ref, reactive: vue.reactive, get updatePassword() {
        return updatePassword;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$j(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "change-password-container" }, [
      vue.createElementVNode("view", { class: "change-password-header" }, [
        vue.createElementVNode("text", { class: "change-password-title" }, "修改密码")
      ]),
      vue.createCommentVNode(" 修改密码表单 "),
      vue.createElementVNode("view", { class: "change-password-form" }, [
        vue.createCommentVNode(" 原密码输入框 "),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "当前密码"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "password",
              class: "form-input",
              placeholder: "请输入当前密码",
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.formData.oldPassword = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.formData.oldPassword]
          ])
        ]),
        vue.createCommentVNode(" 新密码输入框 "),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "新密码"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "password",
              class: "form-input",
              placeholder: "请输入新密码",
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.formData.newPassword = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.formData.newPassword]
          ])
        ]),
        vue.createCommentVNode(" 确认新密码输入框 "),
        vue.createElementVNode("view", { class: "form-group" }, [
          vue.createElementVNode("text", { class: "form-label" }, "确认新密码"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              type: "password",
              class: "form-input",
              placeholder: "请再次输入新密码",
              "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.formData.confirmPassword = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.formData.confirmPassword]
          ])
        ]),
        vue.createCommentVNode(" 密码复杂度提示 "),
        vue.createElementVNode("view", { class: "password-tips" }, [
          vue.createElementVNode("text", { class: "tips-text" }, "密码必须包含大小写字母和数字，长度6-20位")
        ]),
        vue.createCommentVNode(" 提交按钮 "),
        vue.createElementVNode("button", {
          class: "submit-btn",
          loading: $setup.loading,
          onClick: $setup.changePassword
        }, "修改密码", 8, ["loading"]),
        vue.createCommentVNode(" 忘记密码链接 "),
        vue.createElementVNode("view", { class: "forgot-link" }, [
          vue.createElementVNode("text", null, "忘记当前密码？"),
          vue.createElementVNode("view", {
            class: "link",
            onClick: $setup.goToForgotPassword
          }, [
            vue.createElementVNode("text", null, "使用邮箱重置密码")
          ])
        ])
      ])
    ]);
  }
  const PagesChangePasswordChangePassword = /* @__PURE__ */ _export_sfc(_sfc_main$j, [["render", _sfc_render$j], ["__scopeId", "data-v-1cf4ae80"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/change-password/change-password.vue"]]);
  function getConversations() {
    return request({
      url: "/conversations",
      method: "get"
    });
  }
  function deleteConversation(type, targetId) {
    return request({
      url: `/conversations/${type}/${targetId}`,
      method: "delete"
    });
  }
  function markConversationAsRead(type, targetId) {
    return request({
      url: `/conversations/${type}/${targetId}/read`,
      method: "put"
    });
  }
  function updatePrivateConversation(otherUserId, lastMessageId) {
    return request({
      url: "/conversations/private",
      method: "post",
      data: { otherUserId, lastMessageId }
    });
  }
  function updateGroupConversation(groupId, lastMessageId) {
    return request({
      url: "/conversations/group",
      method: "post",
      data: { groupId, lastMessageId }
    });
  }
  const sendPrivateMessage = (receiverId, content, contentType) => {
    return request({
      url: "/messages/private",
      method: "POST",
      data: {
        receiverId,
        content,
        contentType
      }
    });
  };
  const sendPrivateFileMessage = (receiverId, file, fileName) => {
    if (file && file._isUniAppFile) {
      return new Promise((resolve, reject) => {
        const token = getTokenFromStorage();
        const authHeader = token;
        uni.uploadFile({
          url: baseUrl + "/messages/private/file",
          filePath: file.path,
          name: "file",
          formData: {
            receiverId,
            fileName: fileName || file.name
          },
          header: {
            "Authorization": authHeader
          },
          success: (res) => {
            if (res.statusCode === 200) {
              try {
                const data = JSON.parse(res.data);
                if (data.code === 200 && data.data) {
                  resolve(data.data);
                } else {
                  reject(new Error(data.message || "文件上传失败"));
                }
              } catch (error) {
                reject(new Error("解析响应失败"));
              }
            } else {
              reject(new Error(`上传失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (err) => {
            reject(err);
          }
        });
      });
    } else {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("receiverId", receiverId);
      if (fileName) {
        formData.append("fileName", fileName);
      }
      return request({
        url: "/messages/private/file",
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
    }
  };
  const getPrivateMessageHistory = (otherUserId, lastMessageId, limit = 20) => {
    let url = `/messages/private/history?otherUserId=${otherUserId}`;
    if (lastMessageId) {
      url += `&lastMessageId=${lastMessageId}`;
    }
    if (limit !== 20) {
      url += `&limit=${limit}`;
    }
    return request({
      url,
      method: "GET"
    });
  };
  const sendGroupMessage = (groupId, content, contentType) => {
    return request({
      url: `/groups/${groupId}/messages`,
      method: "POST",
      data: {
        content,
        contentType
      }
    });
  };
  const sendGroupFileMessage = (groupId, file, fileName) => {
    if (file && file._isUniAppFile) {
      return new Promise((resolve, reject) => {
        const token = getTokenFromStorage();
        const authHeader = token;
        uni.uploadFile({
          url: baseUrl + "/messages/group/file",
          filePath: file.path,
          name: "file",
          formData: {
            groupId,
            fileName: fileName || file.name
          },
          header: {
            "Authorization": authHeader
          },
          success: (res) => {
            if (res.statusCode === 200) {
              try {
                const data = JSON.parse(res.data);
                if (data.code === 200 && data.data) {
                  resolve(data.data);
                } else {
                  reject(new Error(data.message || "文件上传失败"));
                }
              } catch (error) {
                reject(new Error("解析响应失败"));
              }
            } else {
              reject(new Error(`上传失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (err) => {
            reject(err);
          }
        });
      });
    } else {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("groupId", groupId);
      if (fileName) {
        formData.append("fileName", fileName);
      }
      return request({
        url: "/messages/group/file",
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
    }
  };
  const getGroupMessageHistory = (groupId, lastMessageId, limit = 20) => {
    let url = `/groups/${groupId}/messages`;
    const params = [];
    if (lastMessageId) {
      params.push(`lastMessageId=${lastMessageId}`);
    }
    if (limit !== 20) {
      params.push(`limit=${limit}`);
    }
    if (params.length > 0) {
      url += `?${params.join("&")}`;
    }
    return request({
      url,
      method: "GET"
    });
  };
  const markPrivateMessagesAsRead = (otherUserId) => {
    return request({
      url: `/messages/private/read?otherUserId=${otherUserId}`,
      method: "POST",
      data: {}
    });
  };
  const markGroupMessagesAsRead = (groupId) => {
    return request({
      url: `/messages/group/read?groupId=${groupId}`,
      method: "POST",
      data: {}
    });
  };
  const getTotalUnreadMessageCount = () => {
    return request({
      url: "/messages/unread/total",
      method: "GET"
    });
  };
  const useMessageStore = defineStore("message", {
    state: () => ({
      totalUnreadCount: 0,
      unreadMessagesByConversation: {},
      conversations: [],
      isRefreshingUnread: false,
      refreshDebounceTimer: null,
      lastRefreshTime: 0,
      messageCache: {},
      // 存储每个会话的消息
      syncStatus: {},
      // 同步状态
      pendingMessages: [],
      // 待发送消息队列
      notificationEnabled: true,
      // 是否启用新消息通知
      lastReadTimes: {}
      // 记录每个会话的最后已读时间
    }),
    getters: {
      // 获取指定会话的未读消息数
      getUnreadCountByConversation: (state) => (type, targetId) => {
        const key = `${type}_${targetId}`;
        return state.unreadMessagesByConversation[key] || 0;
      },
      // 获取格式化后的会话列表（包含最后消息摘要和时间格式化）
      formattedConversations: (state) => {
        return state.conversations.map((conversation) => {
          var _a;
          const lastMessageText = formatLastMessage(conversation.lastMessage);
          const lastMessageTime = formatTime((_a = conversation == null ? void 0 : conversation.lastMessage) == null ? void 0 : _a.sentAt);
          const avatarUrl = conversation.avatar ? getFullImageUrl(conversation.avatar, baseUrl) : "/static/default-avatar.png";
          return {
            ...conversation,
            lastMessageText,
            lastMessageTime,
            avatarUrl,
            // 消息预览 - 限制长度
            preview: lastMessageText && lastMessageText.length > 20 ? lastMessageText.substring(0, 20) + "..." : lastMessageText
          };
        });
      },
      // 获取收到新消息的会话列表
      activeConversations: (state) => {
        return state.conversations.filter((conv) => conv.unreadCount > 0);
      }
    },
    actions: {
      // 防抖更新未读消息总数
      updateTotalUnreadCount(count) {
        if (this.isRefreshingUnread || this.totalUnreadCount === count) {
          return;
        }
        this.totalUnreadCount = count;
        this.isRefreshingUnread = true;
        if (this.refreshDebounceTimer) {
          clearTimeout(this.refreshDebounceTimer);
        }
        this.refreshDebounceTimer = setTimeout(() => {
          try {
            if (this.totalUnreadCount > 0) {
              uni.setTabBarBadge({
                index: 0,
                text: this.totalUnreadCount.toString()
              });
            } else {
              uni.removeTabBarBadge({
                index: 0
              });
            }
          } catch (error) {
            formatAppLog("log", "at pinia/message.js:89", "设置标签栏角标失败，可能是自定义标签栏", error);
          }
          uni.$emit("refreshUnread", this.totalUnreadCount);
          uni.$emit("unreadMessageCountChanged", this.totalUnreadCount);
          this.isRefreshingUnread = false;
          this.refreshDebounceTimer = null;
        }, 300);
      },
      // 更新指定会话的未读消息数
      updateUnreadCountByConversation(type, targetId, count) {
        const key = `${type}_${targetId}`;
        if (this.unreadMessagesByConversation[key] !== count) {
          formatAppLog("log", "at pinia/message.js:107", `更新会话 ${type}:${targetId} 的未读消息数: ${count}`);
          this.unreadMessagesByConversation[key] = count;
          const conversation = this.conversations.find(
            (item) => item.type === type && item.targetId === targetId
          );
          if (conversation) {
            conversation.unreadCount = count;
          }
          this.recalculateTotalUnreadCount();
        }
      },
      // 更新未读消息总数（从服务器获取）
      async refreshTotalUnreadCount() {
        try {
          const count = await getTotalUnreadMessageCount();
          this.updateTotalUnreadCount(count);
          return count;
        } catch (error) {
          formatAppLog("error", "at pinia/message.js:131", "获取未读消息总数失败:", error);
          return this.totalUnreadCount;
        }
      },
      // 重新计算未读消息总数
      recalculateTotalUnreadCount() {
        let total = 0;
        for (const key in this.unreadMessagesByConversation) {
          total += this.unreadMessagesByConversation[key];
        }
        if (this.totalUnreadCount !== total) {
          this.updateTotalUnreadCount(total);
        }
      },
      // 从会话列表更新所有未读消息计数
      updateFromConversations(conversations) {
        if (!Array.isArray(conversations)) {
          formatAppLog("warn", "at pinia/message.js:152", "会话列表不是数组:", conversations);
          return;
        }
        const currentIds = this.conversations.map((c) => `${c.type}_${c.targetId}`).sort().join(",");
        const newIds = conversations.map((c) => `${c.type}_${c.targetId}`).sort().join(",");
        const hasContentChanged = conversations.some((conv, index) => {
          const oldConv = this.conversations[index];
          return !oldConv || oldConv.unreadCount !== conv.unreadCount || oldConv.lastMessage && conv.lastMessage && oldConv.lastMessage.id !== conv.lastMessage.id;
        });
        if (currentIds === newIds && !hasContentChanged) {
          formatAppLog("log", "at pinia/message.js:170", "会话列表未变化，跳过更新");
          return;
        }
        formatAppLog("log", "at pinia/message.js:174", "更新会话列表", conversations.length);
        this.conversations = conversations;
        this.unreadMessagesByConversation = {};
        let total = 0;
        if (Array.isArray(conversations)) {
          conversations.forEach((conversation) => {
            if (conversation && conversation.targetId) {
              const key = `${conversation.type}_${conversation.targetId}`;
              const unreadCount = conversation.unreadCount || 0;
              this.unreadMessagesByConversation[key] = unreadCount;
              total += unreadCount;
            }
          });
        }
        this.updateTotalUnreadCount(total);
      },
      // 获取会话列表并更新未读消息计数
      async fetchConversationsAndUpdateUnread(forceRefresh = false) {
        const now2 = Date.now();
        if (!forceRefresh && this.isRefreshingUnread && now2 - this.lastRefreshTime < 5e3) {
          formatAppLog("log", "at pinia/message.js:202", "获取会话请求过于频繁，跳过");
          return this.conversations;
        }
        try {
          this.isRefreshingUnread = true;
          this.lastRefreshTime = now2;
          const cachedData = uni.getStorageSync("conversationsCache");
          if (!forceRefresh && cachedData && cachedData.timestamp && now2 - cachedData.timestamp < 3e4 && cachedData.data.length > 0) {
            formatAppLog("log", "at pinia/message.js:214", "使用缓存的会话数据");
            this.conversations = cachedData.data;
            this.updateFromConversations(cachedData.data);
            setTimeout(() => {
              this._fetchAndUpdateConversations();
            }, 2e3);
            return this.conversations;
          }
          return await this._fetchAndUpdateConversations();
        } catch (error) {
          formatAppLog("error", "at pinia/message.js:229", "获取会话列表失败:", error);
          return this.conversations;
        } finally {
          setTimeout(() => {
            this.isRefreshingUnread = false;
          }, 1e3);
        }
      },
      // 实际获取会话的方法
      async _fetchAndUpdateConversations() {
        try {
          const conversations = await getConversations();
          if (conversations) {
            this.updateFromConversations(conversations);
            uni.setStorageSync("conversationsCache", {
              timestamp: Date.now(),
              data: conversations
            });
          }
          return conversations;
        } catch (error) {
          formatAppLog("error", "at pinia/message.js:253", "获取会话列表错误:", error);
          throw error;
        }
      },
      // 标记会话为已读
      async markConversationAsRead(type, targetId) {
        const key = `${type}_${targetId}`;
        if (this.unreadMessagesByConversation[key]) {
          try {
            await markConversationAsRead(type, targetId);
            formatAppLog("log", "at pinia/message.js:267", `标记会话 ${type}:${targetId} 为已读`);
            this.unreadMessagesByConversation[key] = 0;
            const conversation = this.conversations.find(
              (item) => item.type === type && item.targetId === targetId
            );
            if (conversation) {
              conversation.unreadCount = 0;
            }
            this.lastReadTimes[key] = Date.now();
            this.recalculateTotalUnreadCount();
            return true;
          } catch (error) {
            formatAppLog("error", "at pinia/message.js:289", "标记会话已读失败:", error);
            return false;
          }
        }
        return true;
      },
      // 收到新消息时的处理
      handleNewMessage(message) {
        if (!message || !message.type)
          return false;
        try {
          const { type, data } = message;
          if (type === "private_message" && data) {
            const { senderId, receiverId } = data;
            const isFromMe = data.senderId === userInfo.id;
            const conversationType = "private";
            const targetId = isFromMe ? receiverId : senderId;
            if (!isFromMe) {
              this._increaseUnreadCount(conversationType, targetId);
              if (this.notificationEnabled) {
                this._showNotification(data);
              }
            }
            this.fetchConversationsAndUpdateUnread();
            return true;
          }
          if (type === "group_message" && data) {
            const { groupId, senderId } = data;
            const isFromMe = data.senderId === userInfo.id;
            const conversationType = "group";
            if (!isFromMe) {
              this._increaseUnreadCount(conversationType, groupId);
              if (this.notificationEnabled) {
                this._showNotification(data);
              }
            }
            this.fetchConversationsAndUpdateUnread();
            return true;
          }
        } catch (error) {
          formatAppLog("error", "at pinia/message.js:348", "处理新消息出错:", error);
        }
        return false;
      },
      // 增加会话未读消息计数
      _increaseUnreadCount(type, targetId) {
        const key = `${type}_${targetId}`;
        const currentCount = this.unreadMessagesByConversation[key] || 0;
        this.unreadMessagesByConversation[key] = currentCount + 1;
        const conversation = this.conversations.find(
          (item) => item.type === type && item.targetId === targetId
        );
        if (conversation) {
          conversation.unreadCount = (conversation.unreadCount || 0) + 1;
        }
        this.recalculateTotalUnreadCount();
      },
      // 显示消息通知
      _showNotification(message) {
        try {
          const title = message.sender ? message.sender.nickname || message.sender.username || "新消息" : "新消息";
          const content = formatLastMessage(message);
          uni.showToast({
            title: `${title}: ${content}`,
            icon: "none",
            duration: 3e3,
            position: "top"
          });
          uni.vibrateShort({
            success: function() {
            }
          });
        } catch (error) {
          formatAppLog("error", "at pinia/message.js:395", "显示通知失败:", error);
        }
      },
      // 切换通知状态
      toggleNotifications(enabled) {
        this.notificationEnabled = enabled;
        uni.setStorageSync("notificationEnabled", enabled);
      }
    }
  });
  function formatLastMessage(message) {
    if (!message)
      return "";
    if (message.contentType === "text") {
      return message.content;
    } else if (message.contentType === "image") {
      return "[图片]";
    } else if (message.contentType === "voice") {
      return "[语音]";
    } else if (message.contentType === "video") {
      return "[视频]";
    } else if (message.contentType === "file") {
      return "[文件]";
    } else if (message.contentType === "audio") {
      return "[音频]";
    } else {
      return "[消息]";
    }
  }
  function formatTime(timeString) {
    if (!timeString)
      return "";
    const now2 = /* @__PURE__ */ new Date();
    const date = new Date(timeString);
    const isToday = now2.toDateString() === date.toDateString();
    const yesterday = new Date(now2);
    yesterday.setDate(now2.getDate() - 1);
    const isYesterday = yesterday.toDateString() === date.toDateString();
    const daysDiff = Math.floor((now2 - date) / (1e3 * 60 * 60 * 24));
    const isThisWeek = daysDiff < 7;
    if (isToday) {
      return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
    } else if (isYesterday) {
      return "昨天";
    } else if (isThisWeek) {
      const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
      return weekdays[date.getDay()];
    } else {
      return `${date.getMonth() + 1}/${date.getDate()}`;
    }
  }
  const _sfc_main$i = {
    __name: "CustomTabBar",
    props: {
      currentIndex: {
        type: Number,
        default: 0
      }
    },
    setup(__props, { expose: __expose }) {
      __expose();
      const props = __props;
      let tabSwitchTimer = null;
      let routeSyncTimer = null;
      let updateTimer = null;
      const current = vue.ref(props.currentIndex);
      const safeAreaBottom = vue.ref(0);
      const messageStore = useMessageStore();
      const refreshEventThrottleTimer = vue.ref(null);
      const isSwitching2 = vue.ref(false);
      const safeAreaStyle = vue.computed(() => {
        return {
          paddingBottom: `${safeAreaBottom.value}px`
        };
      });
      const unreadMessageCount = vue.computed(() => {
        return messageStore.totalUnreadCount || 0;
      });
      const tabList = vue.reactive([
        {
          pagePath: "/pages/message-list/message-list",
          text: "消息",
          iconPath: "/static/tabbar/message.svg",
          selectedIconPath: "/static/tabbar/message-active.svg",
          badge: 0
        },
        {
          pagePath: "/pages/contacts/contacts",
          text: "联系人",
          iconPath: "/static/tabbar/contacts.svg",
          selectedIconPath: "/static/tabbar/contacts-active.svg",
          badge: 0
        },
        {
          pagePath: "/pages/moments/moments",
          text: "动态",
          iconPath: "/static/tabbar/moments.svg",
          selectedIconPath: "/static/tabbar/moments-active.svg",
          badge: 0
        },
        {
          pagePath: "/pages/me/me",
          text: "我的",
          iconPath: "/static/tabbar/me.svg",
          selectedIconPath: "/static/tabbar/me-active.svg",
          badge: 0
        }
      ]);
      const updateMessageBadge = () => {
        tabList[0].badge = unreadMessageCount.value;
      };
      const switchTab = (index, url) => {
        if (current.value === index || isSwitching2.value)
          return;
        isSwitching2.value = true;
        current.value = index;
        if (tabSwitchTimer) {
          clearTimeout(tabSwitchTimer);
        }
        uni.$emit("pageWillChange", index);
        uni.switchTab({
          url,
          success: () => {
            current.value = index;
            vue.nextTick(() => {
              uni.$emit("pageChanged", index);
            });
          },
          fail: (err) => {
            formatAppLog("error", "at components/CustomTabBar.vue:123", "标签页切换失败:", err);
            syncWithCurrentRoute();
          },
          complete: () => {
            tabSwitchTimer = setTimeout(() => {
              isSwitching2.value = false;
            }, 300);
          }
        });
      };
      const syncWithCurrentRoute = () => {
        const pages = getCurrentPages();
        if (!pages || pages.length === 0)
          return;
        const currentPage = pages[pages.length - 1];
        const currentRoute = currentPage.route || "";
        let foundIndex = -1;
        tabList.forEach((tab, index) => {
          const tabPath = tab.pagePath.substring(1);
          if (currentRoute === tabPath) {
            foundIndex = index;
          }
        });
        if (foundIndex !== -1 && foundIndex !== current.value) {
          current.value = foundIndex;
        }
      };
      const initMessageListener = () => {
        uni.$on("unreadMessageCountChanged", (count) => {
          if (refreshEventThrottleTimer.value) {
            clearTimeout(refreshEventThrottleTimer.value);
          }
          refreshEventThrottleTimer.value = setTimeout(() => {
            tabList[0].badge = count;
            refreshEventThrottleTimer.value = null;
          }, 200);
        });
        uni.$on("pageWillChange", (index) => {
          if (index !== void 0 && index >= 0 && index < tabList.length) {
            current.value = index;
          }
        });
        uni.$on("pageChanged", (index) => {
          if (index !== void 0 && index >= 0 && index < tabList.length) {
            current.value = index;
          }
        });
        uni.$on("routeChanged", () => {
          if (routeSyncTimer) {
            clearTimeout(routeSyncTimer);
          }
          routeSyncTimer = setTimeout(() => {
            syncWithCurrentRoute();
          }, 50);
        });
        uni.$on("onShow", () => {
          syncWithCurrentRoute();
          updateMessageBadge();
        });
      };
      const cleanupMessageListener = () => {
        if (refreshEventThrottleTimer.value) {
          clearTimeout(refreshEventThrottleTimer.value);
        }
        if (tabSwitchTimer) {
          clearTimeout(tabSwitchTimer);
        }
        if (routeSyncTimer) {
          clearTimeout(routeSyncTimer);
        }
        if (updateTimer) {
          clearTimeout(updateTimer);
        }
        uni.$off("unreadMessageCountChanged");
        uni.$off("pageWillChange");
        uni.$off("pageChanged");
        uni.$off("routeChanged");
        uni.$off("onShow");
      };
      const getSafeAreaBottom = () => {
        try {
          const systemInfo = uni.getSystemInfoSync();
          const safeArea = systemInfo.safeArea;
          if (safeArea) {
            const bottom = systemInfo.screenHeight - safeArea.bottom;
            safeAreaBottom.value = bottom;
          } else {
            safeAreaBottom.value = 0;
          }
        } catch (e) {
          formatAppLog("error", "at components/CustomTabBar.vue:249", "获取安全区域失败:", e);
          safeAreaBottom.value = 0;
        }
      };
      vue.watch(() => props.currentIndex, (newVal) => {
        if (newVal >= 0 && newVal < tabList.length && !isSwitching2.value) {
          current.value = newVal;
        }
      }, { immediate: true });
      vue.watch(() => unreadMessageCount.value, () => {
        if (updateTimer) {
          clearTimeout(updateTimer);
        }
        updateTimer = setTimeout(() => {
          updateMessageBadge();
        }, 100);
      });
      vue.onActivated(() => {
        syncWithCurrentRoute();
        updateMessageBadge();
      });
      const getAndUpdateUnreadCount = async () => {
        try {
          tabList[0].badge = unreadMessageCount.value;
          formatAppLog("log", "at components/CustomTabBar.vue:285", "更新未读消息数:", tabList[0].badge);
        } catch (error) {
          formatAppLog("error", "at components/CustomTabBar.vue:287", "获取未读消息数失败:", error);
        }
      };
      vue.onMounted(() => {
        getSafeAreaBottom();
        initMessageListener();
        getAndUpdateUnreadCount();
        const intervalId = setInterval(() => {
          getAndUpdateUnreadCount();
        }, 3e4);
        uni.hideTabBar({
          animation: false
        });
        vue.nextTick(() => {
          syncWithCurrentRoute();
        });
        uni.$emit("tabBarMounted");
        vue.onUnmounted(() => {
          if (intervalId)
            clearInterval(intervalId);
          uni.$off("unreadMessageCountChanged");
          uni.$off("pageWillChange");
          uni.$off("pageChanged");
        });
      });
      vue.watch(() => unreadMessageCount.value, (newCount) => {
        tabList[0].badge = newCount;
      });
      const __returned__ = { props, get tabSwitchTimer() {
        return tabSwitchTimer;
      }, set tabSwitchTimer(v) {
        tabSwitchTimer = v;
      }, get routeSyncTimer() {
        return routeSyncTimer;
      }, set routeSyncTimer(v) {
        routeSyncTimer = v;
      }, get updateTimer() {
        return updateTimer;
      }, set updateTimer(v) {
        updateTimer = v;
      }, current, safeAreaBottom, messageStore, refreshEventThrottleTimer, isSwitching: isSwitching2, safeAreaStyle, unreadMessageCount, tabList, updateMessageBadge, switchTab, syncWithCurrentRoute, initMessageListener, cleanupMessageListener, getSafeAreaBottom, getAndUpdateUnreadCount, ref: vue.ref, onMounted: vue.onMounted, computed: vue.computed, watch: vue.watch, onUnmounted: vue.onUnmounted, reactive: vue.reactive, nextTick: vue.nextTick, onActivated: vue.onActivated, get useMessageStore() {
        return useMessageStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$i(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: "tab-bar-container",
        style: vue.normalizeStyle($setup.safeAreaStyle)
      },
      [
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($setup.tabList, (item, index) => {
            return vue.openBlock(), vue.createElementBlock("view", {
              key: index,
              class: vue.normalizeClass(["tab-item", { active: $setup.current === index }]),
              onClick: ($event) => $setup.switchTab(index, item.pagePath)
            }, [
              vue.createElementVNode("view", { class: "tab-icon" }, [
                $setup.current === index ? (vue.openBlock(), vue.createElementBlock("image", {
                  key: 0,
                  src: item.selectedIconPath,
                  class: "icon-image",
                  mode: "aspectFit"
                }, null, 8, ["src"])) : (vue.openBlock(), vue.createElementBlock("image", {
                  key: 1,
                  src: item.iconPath,
                  class: "icon-image",
                  mode: "aspectFit"
                }, null, 8, ["src"])),
                item.badge && item.badge > 0 ? (vue.openBlock(), vue.createElementBlock(
                  "view",
                  {
                    key: 2,
                    class: "badge"
                  },
                  vue.toDisplayString(item.badge > 99 ? "99+" : item.badge),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true)
              ]),
              vue.createElementVNode(
                "text",
                {
                  class: vue.normalizeClass(["tab-text", { "active-text": $setup.current === index }])
                },
                vue.toDisplayString(item.text),
                3
                /* TEXT, CLASS */
              )
            ], 10, ["onClick"]);
          }),
          128
          /* KEYED_FRAGMENT */
        ))
      ],
      4
      /* STYLE */
    );
  }
  const CustomTabBar = /* @__PURE__ */ _export_sfc(_sfc_main$i, [["render", _sfc_render$i], ["__scopeId", "data-v-6def6a3b"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/components/CustomTabBar.vue"]]);
  const _sfc_main$h = {
    __name: "me",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const userInfo2 = vue.ref(null);
      const isLoading = vue.ref(true);
      const getUserInfo = async () => {
        try {
          isLoading.value = true;
          if (!getTokenFromStorage()) {
            formatAppLog("log", "at pages/me/me.vue:20", "用户未登录，显示登录界面");
            isLoading.value = false;
            return;
          }
          try {
            formatAppLog("log", "at pages/me/me.vue:26", "尝试获取用户信息");
            await userStore.fetchUserInfo();
            userInfo2.value = userStore.userInfo;
            formatAppLog("log", "at pages/me/me.vue:29", "获取用户信息成功:", userInfo2.value);
          } catch (error) {
            formatAppLog("error", "at pages/me/me.vue:31", "获取用户信息失败:", error);
            if (error.code === 401) {
              formatAppLog("log", "at pages/me/me.vue:35", "401错误，已由request拦截器处理");
              return;
            }
            uni.showToast({
              title: "获取用户信息失败，请下拉刷新重试",
              icon: "none",
              duration: 2e3
            });
            userInfo2.value = {
              nickname: "加载失败",
              email: userStore.userInfo.email || "请重试",
              bio: "获取信息失败，请下拉刷新"
            };
          }
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      const getAvatarUrl = (url) => {
        if (!url)
          return "/static/default-avatar.png";
        return getFullImageUrl(url, baseUrl);
      };
      const goToEditProfile = () => {
        if (!ensureAuthenticated())
          return;
        uni.navigateTo({
          url: "/pages/me/edit-profile"
        });
      };
      const navigateToSettings = () => {
        uni.showToast({
          title: "设置功能即将上线",
          icon: "none"
        });
      };
      const goToChangePassword = () => {
        if (!ensureAuthenticated())
          return;
        uni.navigateTo({
          url: "/pages/change-password/change-password"
        });
      };
      const handleLogout = async () => {
        try {
          await userStore.logout();
          uni.reLaunch({
            url: "/pages/login/login"
          });
        } catch (error) {
          formatAppLog("error", "at pages/me/me.vue:101", "退出登录失败:", error);
          uni.showToast({
            title: "退出登录失败",
            icon: "none"
          });
        }
      };
      vue.onMounted(() => {
        getUserInfo();
      });
      vue.onUnmounted(() => {
      });
      __expose({
        onPullDownRefresh() {
          formatAppLog("log", "at pages/me/me.vue:122", "触发下拉刷新");
          getUserInfo();
        },
        onShow() {
          formatAppLog("log", "at pages/me/me.vue:127", "页面显示，刷新用户信息");
          getUserInfo();
        }
      });
      const __returned__ = { userStore, userInfo: userInfo2, isLoading, getUserInfo, getAvatarUrl, goToEditProfile, navigateToSettings, goToChangePassword, handleLogout, ref: vue.ref, onMounted: vue.onMounted, onUnmounted: vue.onUnmounted, get useUserStore() {
        return useUserStore;
      }, get ensureAuthenticated() {
        return ensureAuthenticated;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get getFullImageUrl() {
        return getFullImageUrl;
      }, get baseUrl() {
        return baseUrl;
      }, CustomTabBar };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$h(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b, _c, _d;
    return vue.openBlock(), vue.createElementBlock("view", { class: "me-container tabbar-page-fix" }, [
      vue.createCommentVNode(" 自定义导航栏 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", { class: "title" }, "个人中心"),
        vue.createElementVNode("view", { class: "header-right" }, [
          vue.createElementVNode("text", {
            class: "fa-icon",
            onClick: $setup.navigateToSettings
          }, "")
        ])
      ]),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", null, "加载中...")
      ])) : !$setup.userStore.isLoggedIn ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 未登录状态显示登录提示 "),
          vue.createElementVNode("view", { class: "not-logged-in" }, [
            vue.createElementVNode("text", { class: "login-prompt" }, "您尚未登录"),
            vue.createElementVNode("button", {
              class: "login-btn",
              onClick: _cache[0] || (_cache[0] = () => _ctx.uni.navigateTo({ url: "/pages/login/login" }))
            }, " 立即登录 ")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 已登录状态显示个人信息 "),
          vue.createCommentVNode(" 个人信息卡片 "),
          vue.createElementVNode("view", { class: "user-card" }, [
            vue.createElementVNode("view", { class: "user-info" }, [
              vue.createElementVNode("image", {
                class: "avatar",
                src: $setup.getAvatarUrl((_a = $setup.userInfo) == null ? void 0 : _a.avatarUrl),
                mode: "aspectFill"
              }, null, 8, ["src"]),
              vue.createElementVNode("view", { class: "user-details" }, [
                vue.createElementVNode(
                  "text",
                  { class: "nickname" },
                  vue.toDisplayString(((_b = $setup.userInfo) == null ? void 0 : _b.nickname) || "未设置昵称"),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "text",
                  { class: "email" },
                  vue.toDisplayString((_c = $setup.userInfo) == null ? void 0 : _c.email),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "text",
                  { class: "signature" },
                  vue.toDisplayString(((_d = $setup.userInfo) == null ? void 0 : _d.bio) || "这个人很懒，什么都没写~"),
                  1
                  /* TEXT */
                )
              ])
            ]),
            vue.createElementVNode("button", {
              class: "edit-btn",
              onClick: $setup.goToEditProfile
            }, "编辑资料")
          ]),
          vue.createCommentVNode(" 设置列表 "),
          vue.createElementVNode("view", { class: "settings-list" }, [
            vue.createElementVNode("view", { class: "settings-group" }, [
              vue.createElementVNode("view", {
                class: "settings-item",
                onClick: $setup.goToChangePassword
              }, [
                vue.createElementVNode("text", { class: "item-label" }, "修改密码"),
                vue.createElementVNode("text", { class: "item-arrow" }, ">")
              ]),
              vue.createElementVNode("view", { class: "settings-item" }, [
                vue.createElementVNode("text", { class: "item-label" }, "隐私设置"),
                vue.createElementVNode("text", { class: "item-arrow" }, ">")
              ]),
              vue.createElementVNode("view", { class: "settings-item" }, [
                vue.createElementVNode("text", { class: "item-label" }, "消息通知"),
                vue.createElementVNode("text", { class: "item-arrow" }, ">")
              ])
            ]),
            vue.createElementVNode("view", { class: "settings-group" }, [
              vue.createElementVNode("view", { class: "settings-item" }, [
                vue.createElementVNode("text", { class: "item-label" }, "关于我们"),
                vue.createElementVNode("text", { class: "item-arrow" }, ">")
              ]),
              vue.createElementVNode("view", { class: "settings-item" }, [
                vue.createElementVNode("text", { class: "item-label" }, "帮助与反馈"),
                vue.createElementVNode("text", { class: "item-arrow" }, ">")
              ])
            ])
          ]),
          vue.createCommentVNode(" 退出登录按钮 "),
          vue.createElementVNode("button", {
            class: "logout-btn",
            onClick: $setup.handleLogout
          }, "退出登录")
        ],
        64
        /* STABLE_FRAGMENT */
      )),
      vue.createCommentVNode(" 自定义底部标签栏 "),
      vue.createVNode($setup["CustomTabBar"], {
        currentIndex: 3,
        class: "tab-bar-fixed"
      })
    ]);
  }
  const PagesMeMe = /* @__PURE__ */ _export_sfc(_sfc_main$h, [["render", _sfc_render$h], ["__scopeId", "data-v-19c123a7"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/me/me.vue"]]);
  defineStore("group", () => {
    const groups = vue.ref([]);
    const currentGroup = vue.ref(null);
    const groupMembers = vue.ref([]);
    const loadingGroups = vue.ref(false);
    const fetchUserGroups = async () => {
      try {
        loadingGroups.value = true;
        const groupList = await getUserGroups();
        if (Array.isArray(groupList)) {
          groups.value = groupList.map((group) => {
            if (group && group.id) {
              return {
                ...group,
                id: formatPreciseId(group.id)
              };
            }
            return group;
          });
        } else {
          groups.value = [];
        }
        return groups.value;
      } catch (error) {
        formatAppLog("error", "at pinia/group.js:36", "获取群组列表失败:", error);
        throw error;
      } finally {
        loadingGroups.value = false;
      }
    };
    const fetchGroupById = async (groupId) => {
      const preciseId = formatPreciseId(groupId);
      try {
        const groupInfo = await getGroupById(preciseId);
        if (groupInfo && groupInfo.id) {
          const processedGroup = {
            ...groupInfo,
            id: formatPreciseId(groupInfo.id)
          };
          currentGroup.value = processedGroup;
          return processedGroup;
        }
        return null;
      } catch (error) {
        formatAppLog("error", "at pinia/group.js:63", `获取群组(ID=${preciseId})详情失败:`, error);
        throw error;
      }
    };
    const updateGroupAvatar2 = (groupId, avatarUrl) => {
      const preciseId = formatPreciseId(groupId);
      const index = groups.value.findIndex((g) => formatPreciseId(g.id) === preciseId);
      if (index !== -1) {
        groups.value[index].avatarUrl = avatarUrl;
      }
      if (currentGroup.value && formatPreciseId(currentGroup.value.id) === preciseId) {
        currentGroup.value.avatarUrl = avatarUrl;
      }
    };
    const clearCurrentGroup = () => {
      currentGroup.value = null;
      groupMembers.value = [];
    };
    const reset = () => {
      groups.value = [];
      currentGroup.value = null;
      groupMembers.value = [];
      loadingGroups.value = false;
    };
    return {
      groups,
      currentGroup,
      groupMembers,
      loadingGroups,
      fetchUserGroups,
      fetchGroupById,
      updateGroupAvatar: updateGroupAvatar2,
      clearCurrentGroup,
      reset
    };
  });
  const createGroup = (name, description, memberIds) => {
    const preciseIds = Array.isArray(memberIds) ? memberIds.map((id) => typeof id === "string" ? id : formatPreciseId(id)) : memberIds;
    return request({
      url: "/groups",
      method: "POST",
      data: { name, description, memberIds: preciseIds }
    });
  };
  const getUserGroups = () => {
    return request({
      url: "/groups",
      method: "GET"
    });
  };
  const getGroupById = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}`,
      method: "GET"
    });
  };
  const getGroupMembers = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}/members`,
      method: "GET"
    });
  };
  const getGroupMembersWithRoles = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}/members/roles`,
      method: "GET"
    });
  };
  const quitGroup = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}/quit`,
      method: "POST"
    });
  };
  const updateGroup = (groupId, data) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}`,
      method: "PUT",
      data
    });
  };
  const addGroupMembers = (groupId, memberIds) => {
    const preciseIds = Array.isArray(memberIds) ? memberIds.map((id) => typeof id === "string" ? id : formatPreciseId(id)) : [];
    const preciseGroupId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseGroupId}/members`,
      method: "POST",
      data: { memberIds: preciseIds }
    });
  };
  const removeGroupMember = (groupId, memberId) => {
    const preciseGroupId = formatPreciseId(groupId);
    const preciseMemberId = formatPreciseId(memberId);
    return request({
      url: `/groups/${preciseGroupId}/members/${preciseMemberId}`,
      method: "DELETE"
    });
  };
  const setGroupMemberRole = (groupId, memberId, isAdmin) => {
    const preciseGroupId = formatPreciseId(groupId);
    const preciseMemberId = formatPreciseId(memberId);
    return request({
      url: `/groups/${preciseGroupId}/members/${preciseMemberId}/role`,
      method: "PUT",
      data: { isAdmin }
    });
  };
  const transferGroupOwnership = (groupId, newOwnerId) => {
    const preciseGroupId = formatPreciseId(groupId);
    const preciseNewOwnerId = formatPreciseId(newOwnerId);
    return request({
      url: `/groups/${preciseGroupId}/transfer-ownership/${preciseNewOwnerId}`,
      method: "POST"
    });
  };
  const deleteGroup = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/${preciseId}`,
      method: "DELETE"
    });
  };
  const updateGroupAvatar = (groupId, file) => {
    if (file && file._isUniAppFile) {
      return new Promise((resolve, reject) => {
        const token = getTokenFromStorage();
        const authHeader = token;
        uni.uploadFile({
          url: baseUrl + `/groups/${groupId}/avatar`,
          filePath: file.path,
          name: "file",
          header: {
            "Authorization": authHeader
          },
          success: (res) => {
            if (res.statusCode === 200) {
              try {
                const data = JSON.parse(res.data);
                if (data.code === 200 && data.data) {
                  resolve(data.data);
                } else {
                  reject(new Error(data.message || "群头像上传失败"));
                }
              } catch (error) {
                reject(new Error("解析响应失败"));
              }
            } else {
              reject(new Error(`上传失败，状态码: ${res.statusCode}`));
            }
          },
          fail: (err) => {
            reject(err);
          }
        });
      });
    } else {
      const formData = new FormData();
      formData.append("file", file);
      return request({
        url: `/groups/${groupId}/avatar`,
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
    }
  };
  const searchGroupById = (groupId) => {
    const preciseId = formatPreciseId(groupId);
    return request({
      url: `/groups/search/${preciseId}`,
      method: "GET"
    });
  };
  const searchPublicGroups = (keyword, limit = 10) => {
    if (!keyword || keyword.trim() === "") {
      return Promise.reject(new Error("搜索关键词不能为空"));
    }
    const encodedKeyword = encodeURIComponent(keyword.trim());
    return request({
      url: `/groups/search?keyword=${encodedKeyword}&limit=${limit}`,
      method: "GET"
    });
  };
  const chooseAndProcessImage = async (options = {}) => {
    const defaultOptions = {
      count: 1,
      sizeType: ["compressed", "original"],
      // 添加original选项，确保可以获取原图
      sourceType: ["album", "camera"],
      compress: true,
      validate: true,
      maxSize: 5 * 1024 * 1024,
      allowedTypes: ["jpg", "jpeg", "png", "gif", "webp"],
      compressOptions: {
        quality: 80,
        width: 800,
        height: 800
      },
      // 是否在压缩失败时跳过压缩
      skipCompressOnError: true
    };
    const finalOptions = { ...defaultOptions, ...options };
    try {
      formatAppLog("log", "at utils/file-upload.js:153", "开始选择图片...");
      const result = await new Promise((resolve, reject) => {
        uni.chooseImage({
          count: finalOptions.count,
          sizeType: finalOptions.sizeType,
          sourceType: finalOptions.sourceType,
          success: (res) => {
            formatAppLog("log", "at utils/file-upload.js:161", "选择图片成功:", res);
            resolve(res);
          },
          fail: (err) => {
            formatAppLog("error", "at utils/file-upload.js:165", "选择图片失败:", err);
            reject(err);
          }
        });
      });
      if (!result || !result.tempFilePaths || result.tempFilePaths.length === 0) {
        formatAppLog("error", "at utils/file-upload.js:172", "选择图片失败: 没有获取到图片路径");
        throw new Error("没有获取到图片，请重试");
      }
      const imagePath = result.tempFilePaths[0];
      const imageFile = result.tempFiles && result.tempFiles[0];
      formatAppLog("log", "at utils/file-upload.js:180", "已选择图片:", {
        path: imagePath,
        size: imageFile ? imageFile.size : "未知",
        type: imageFile ? imageFile.type : "未知"
      });
      const file = await convertUniFileToWebFile(imagePath, imageFile);
      return file;
    } catch (error) {
      formatAppLog("error", "at utils/file-upload.js:192", "选择和处理图片失败:", error);
      throw error;
    }
  };
  const convertUniFileToWebFile = async (filePath, fileInfo = null) => {
    return {
      path: filePath,
      name: (fileInfo == null ? void 0 : fileInfo.name) || getFileNameFromPath(filePath),
      size: (fileInfo == null ? void 0 : fileInfo.size) || 0,
      type: (fileInfo == null ? void 0 : fileInfo.type) || getMimeTypeFromPath(filePath),
      // 用于在上传时使用uni.uploadFile替代fetch/xhr上传
      _isUniAppFile: true
    };
  };
  const getFileNameFromPath = (path) => {
    if (!path)
      return "unknown_file";
    return path.split("/").pop() || "unknown_file";
  };
  const getMimeTypeFromPath = (path) => {
    var _a;
    if (!path)
      return "application/octet-stream";
    const extension = (_a = path.split(".").pop()) == null ? void 0 : _a.toLowerCase();
    const mimeTypes = {
      "jpg": "image/jpeg",
      "jpeg": "image/jpeg",
      "png": "image/png",
      "gif": "image/gif",
      "webp": "image/webp",
      "pdf": "application/pdf",
      "doc": "application/msword",
      "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "xls": "application/vnd.ms-excel",
      "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "ppt": "application/vnd.ms-powerpoint",
      "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "mp3": "audio/mpeg",
      "mp4": "video/mp4",
      "txt": "text/plain"
    };
    return mimeTypes[extension] || "application/octet-stream";
  };
  const _sfc_main$g = {
    __name: "AvatarUploader",
    props: {
      // 类型: 'user' 或 'group'
      type: {
        type: String,
        default: "user",
        validator: (val) => ["user", "group"].includes(val)
      },
      // 当前头像URL
      currentAvatarUrl: {
        type: String,
        default: ""
      },
      // 当type为group时，需要提供groupId
      groupId: {
        type: String,
        default: ""
      },
      // 自定义提示文字
      hint: {
        type: String,
        default: ""
      },
      // 图片处理选项
      imageOptions: {
        type: Object,
        default: () => ({})
      }
    },
    emits: ["success", "error"],
    setup(__props, { expose: __expose, emit: __emit }) {
      const props = __props;
      const emit = __emit;
      const loading = vue.ref(false);
      const avatarUrl = vue.ref(props.currentAvatarUrl);
      const hintText = vue.computed(() => {
        return props.hint || (props.type === "user" ? "点击更换头像" : "点击设置群头像");
      });
      const displayAvatarUrl = vue.computed(() => {
        if (!avatarUrl.value) {
          return getDefaultAvatar();
        }
        return getFullImageUrl(avatarUrl.value, baseUrl);
      });
      const getDefaultAvatar = () => {
        return props.type === "user" ? AVATAR_CONFIG.defaultUserAvatar : AVATAR_CONFIG.defaultGroupAvatar;
      };
      const handleUpload = async () => {
        try {
          const defaultOptions = {
            compress: false,
            // 禁用压缩
            validate: true,
            maxSize: AVATAR_CONFIG.maxSize,
            allowedTypes: AVATAR_CONFIG.allowedTypes,
            compressOptions: {
              quality: 80,
              width: 400,
              height: 400
            }
          };
          const options = { ...defaultOptions, ...props.imageOptions };
          loading.value = true;
          uni.chooseImage({
            count: 1,
            sizeType: ["original", "compressed"],
            sourceType: ["album", "camera"],
            success: async (res) => {
              try {
                if (!res.tempFilePaths || !res.tempFilePaths.length) {
                  loading.value = false;
                  return;
                }
                const filePath = res.tempFilePaths[0];
                const tempFile = res.tempFiles[0];
                formatAppLog("log", "at components/AvatarUploader.vue:118", "选择头像成功:", filePath);
                let result;
                if (props.type === "user") {
                  formatAppLog("log", "at components/AvatarUploader.vue:124", "开始上传用户头像");
                  const file = {
                    path: filePath,
                    name: (tempFile == null ? void 0 : tempFile.name) || getFileNameFromPath2(filePath),
                    size: (tempFile == null ? void 0 : tempFile.size) || 0,
                    type: (tempFile == null ? void 0 : tempFile.type) || "image/jpeg",
                    _isUniAppFile: true
                  };
                  result = await updateAvatar(file);
                } else if (props.type === "group") {
                  if (!props.groupId) {
                    throw new Error("上传群头像需要提供groupId");
                  }
                  formatAppLog("log", "at components/AvatarUploader.vue:141", "开始上传群组头像, 群组ID:", props.groupId);
                  const file = {
                    path: filePath,
                    name: (tempFile == null ? void 0 : tempFile.name) || getFileNameFromPath2(filePath),
                    size: (tempFile == null ? void 0 : tempFile.size) || 0,
                    type: (tempFile == null ? void 0 : tempFile.type) || "image/jpeg",
                    _isUniAppFile: true
                  };
                  result = await updateGroupAvatar(props.groupId, file);
                }
                formatAppLog("log", "at components/AvatarUploader.vue:155", "头像上传结果:", result);
                if (result) {
                  avatarUrl.value = result;
                  emit("success", result);
                  uni.showToast({
                    title: "头像上传成功",
                    icon: "success"
                  });
                } else {
                  formatAppLog("error", "at components/AvatarUploader.vue:169", "上传结果为空");
                  throw new Error("上传失败，服务器没有返回有效的URL");
                }
              } catch (error) {
                formatAppLog("error", "at components/AvatarUploader.vue:173", "上传头像失败:", error);
                uni.showToast({
                  title: "上传失败: " + (error.message || "未知错误"),
                  icon: "none"
                });
              } finally {
                loading.value = false;
              }
            },
            fail: (err) => {
              formatAppLog("error", "at components/AvatarUploader.vue:183", "选择头像失败:", err);
              uni.showToast({
                title: "选择头像失败",
                icon: "none"
              });
              loading.value = false;
            }
          });
        } catch (error) {
          formatAppLog("error", "at components/AvatarUploader.vue:240", "上传头像失败:", error);
          uni.showToast({
            title: "上传失败: " + (error.message || "未知错误"),
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const getFileNameFromPath2 = (path) => {
        if (!path)
          return "avatar.jpg";
        return path.split("/").pop() || "avatar.jpg";
      };
      __expose({
        // 手动设置头像URL
        setAvatarUrl(url) {
          avatarUrl.value = url;
        },
        // 手动触发上传
        triggerUpload() {
          handleUpload();
        }
      });
      const __returned__ = { props, emit, loading, avatarUrl, hintText, displayAvatarUrl, getDefaultAvatar, handleUpload, getFileNameFromPath: getFileNameFromPath2, ref: vue.ref, computed: vue.computed, get updateAvatar() {
        return updateAvatar;
      }, get updateGroupAvatar() {
        return updateGroupAvatar;
      }, get chooseAndProcessImage() {
        return chooseAndProcessImage;
      }, get AVATAR_CONFIG() {
        return AVATAR_CONFIG;
      }, get getFullImageUrl() {
        return getFullImageUrl;
      }, get baseUrl() {
        return baseUrl;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$g(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "avatar-uploader" }, [
      vue.createElementVNode("image", {
        class: "avatar",
        src: $setup.displayAvatarUrl,
        mode: "aspectFill",
        onClick: $setup.handleUpload
      }, null, 8, ["src"]),
      vue.createElementVNode(
        "text",
        { class: "upload-text" },
        vue.toDisplayString($setup.hintText),
        1
        /* TEXT */
      ),
      $setup.loading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-overlay"
      }, [
        vue.createElementVNode("view", { class: "loading-icon" })
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" Canvas用于图片压缩 "),
      vue.createElementVNode("canvas", {
        "canvas-id": "compressCanvas",
        style: { "position": "absolute", "width": "1px", "height": "1px", "left": "-999px" }
      })
    ]);
  }
  const AvatarUploader = /* @__PURE__ */ _export_sfc(_sfc_main$g, [["render", _sfc_render$g], ["__scopeId", "data-v-e2f361ce"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/components/AvatarUploader.vue"]]);
  const _sfc_main$f = {
    __name: "edit-profile",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const loading = vue.ref(false);
      const isLoggedIn = vue.ref(true);
      const userForm = vue.reactive({
        nickname: "",
        bio: "",
        gender: ""
      });
      const checkLoginStatus = () => {
        const hasToken = !!getTokenFromStorage();
        isLoggedIn.value = hasToken;
        return hasToken;
      };
      const initUserInfo = () => {
        if (!checkLoginStatus()) {
          formatAppLog("log", "at pages/me/edit-profile.vue:31", "用户未登录，无法编辑个人资料");
          uni.showToast({
            title: "请先登录",
            icon: "none",
            duration: 2e3
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 2e3);
          return;
        }
        const info = userStore.userInfo;
        if (info) {
          userForm.nickname = info.nickname || "";
          userForm.bio = info.bio || "";
          userForm.gender = info.gender || "";
        } else {
          userStore.fetchUserInfo().then(() => {
            const newInfo = userStore.userInfo;
            userForm.nickname = newInfo.nickname || "";
            userForm.bio = newInfo.bio || "";
            userForm.gender = newInfo.gender || "";
          }).catch((err) => {
            formatAppLog("error", "at pages/me/edit-profile.vue:57", "获取用户信息失败:", err);
            if (err.code === 401) {
              uni.navigateBack();
            }
          });
        }
      };
      const handleAvatarSuccess = async (newAvatarUrl) => {
        await userStore.fetchUserInfo();
      };
      const chooseAndUploadAvatar = async () => {
        if (!checkLoginStatus()) {
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          return;
        }
        try {
          const [tempFile] = await uni.chooseImage({
            count: 1,
            sizeType: ["compressed"],
            sourceType: ["album", "camera"]
          });
          loading.value = true;
          await updateAvatar(tempFile.tempFilePaths[0]);
          await userStore.fetchUserInfo();
          uni.showToast({
            title: "头像更新成功",
            icon: "success"
          });
        } catch (error) {
          formatAppLog("error", "at pages/me/edit-profile.vue:95", "上传头像失败:", error);
          if (error.code === 401) {
            return;
          }
          uni.showToast({
            title: "上传头像失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      const saveUserInfo = async () => {
        if (!checkLoginStatus()) {
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          return;
        }
        if (!userForm.nickname) {
          uni.showToast({
            title: "请输入昵称",
            icon: "none"
          });
          return;
        }
        try {
          loading.value = true;
          await updateUserInfo(userForm);
          await userStore.fetchUserInfo();
          uni.showToast({
            title: "保存成功",
            icon: "success"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/me/edit-profile.vue:141", "保存用户信息失败:", error);
          if (error.code === 401) {
            return;
          }
          uni.showToast({
            title: "保存失败",
            icon: "none"
          });
        } finally {
          loading.value = false;
        }
      };
      vue.onMounted(() => {
        initUserInfo();
      });
      const __returned__ = { userStore, loading, isLoggedIn, userForm, checkLoginStatus, initUserInfo, handleAvatarSuccess, chooseAndUploadAvatar, saveUserInfo, ref: vue.ref, reactive: vue.reactive, onMounted: vue.onMounted, get useUserStore() {
        return useUserStore;
      }, get updateUserInfo() {
        return updateUserInfo;
      }, get updateAvatar() {
        return updateAvatar;
      }, get ensureAuthenticated() {
        return ensureAuthenticated;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, AvatarUploader, get chooseAndProcessImage() {
        return chooseAndProcessImage;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$f(_ctx, _cache, $props, $setup, $data, $options) {
    var _a;
    return vue.openBlock(), vue.createElementBlock("view", { class: "edit-profile-container" }, [
      vue.createCommentVNode(" 未登录状态 "),
      !$setup.isLoggedIn ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "not-logged-in"
      }, [
        vue.createElementVNode("text", { class: "login-prompt" }, "您尚未登录"),
        vue.createElementVNode("button", {
          class: "login-btn",
          onClick: _cache[0] || (_cache[0] = () => _ctx.uni.navigateTo({ url: "/pages/login/login" }))
        }, " 立即登录 ")
      ])) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 已登录状态 "),
          vue.createCommentVNode(" 头像设置 "),
          vue.createElementVNode("view", { class: "avatar-section" }, [
            vue.createElementVNode("text", { class: "section-title" }, "头像"),
            vue.createCommentVNode(" 使用AvatarUploader组件 "),
            vue.createVNode($setup["AvatarUploader"], {
              type: "user",
              currentAvatarUrl: (_a = $setup.userStore.userInfo) == null ? void 0 : _a.avatarUrl,
              hint: "点击更换头像",
              onSuccess: $setup.handleAvatarSuccess
            }, null, 8, ["currentAvatarUrl"])
          ]),
          vue.createCommentVNode(" 基本信息表单 "),
          vue.createElementVNode("view", { class: "form-section" }, [
            vue.createElementVNode("view", { class: "form-group" }, [
              vue.createElementVNode("text", { class: "form-label" }, "昵称"),
              vue.withDirectives(vue.createElementVNode(
                "input",
                {
                  type: "text",
                  class: "form-input",
                  placeholder: "请输入昵称",
                  "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.userForm.nickname = $event)
                },
                null,
                512
                /* NEED_PATCH */
              ), [
                [vue.vModelText, $setup.userForm.nickname]
              ])
            ]),
            vue.createElementVNode("view", { class: "form-group" }, [
              vue.createElementVNode("text", { class: "form-label" }, "个性签名"),
              vue.withDirectives(vue.createElementVNode(
                "textarea",
                {
                  class: "form-textarea",
                  placeholder: "介绍一下自己吧",
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.userForm.bio = $event),
                  maxlength: "50"
                },
                null,
                512
                /* NEED_PATCH */
              ), [
                [vue.vModelText, $setup.userForm.bio]
              ])
            ]),
            vue.createElementVNode("view", { class: "form-group" }, [
              vue.createElementVNode("text", { class: "form-label" }, "性别"),
              vue.createElementVNode(
                "radio-group",
                {
                  class: "radio-group",
                  onChange: _cache[3] || (_cache[3] = (e) => $setup.userForm.gender = e.detail.value)
                },
                [
                  vue.createElementVNode("label", { class: "radio-label" }, [
                    vue.createElementVNode("radio", {
                      value: "male",
                      color: "#a691ff",
                      checked: $setup.userForm.gender === "male"
                    }, null, 8, ["checked"]),
                    vue.createElementVNode("text", null, "男")
                  ]),
                  vue.createElementVNode("label", { class: "radio-label" }, [
                    vue.createElementVNode("radio", {
                      value: "female",
                      color: "#a691ff",
                      checked: $setup.userForm.gender === "female"
                    }, null, 8, ["checked"]),
                    vue.createElementVNode("text", null, "女")
                  ]),
                  vue.createElementVNode("label", { class: "radio-label" }, [
                    vue.createElementVNode("radio", {
                      value: "",
                      color: "#a691ff",
                      checked: $setup.userForm.gender === ""
                    }, null, 8, ["checked"]),
                    vue.createElementVNode("text", null, "不展示")
                  ])
                ],
                32
                /* NEED_HYDRATION */
              )
            ])
          ]),
          vue.createCommentVNode(" 保存按钮 "),
          vue.createElementVNode("button", {
            class: "save-btn",
            loading: $setup.loading,
            onClick: $setup.saveUserInfo
          }, "保存修改", 8, ["loading"])
        ],
        64
        /* STABLE_FRAGMENT */
      ))
    ]);
  }
  const PagesMeEditProfile = /* @__PURE__ */ _export_sfc(_sfc_main$f, [["render", _sfc_render$f], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/me/edit-profile.vue"]]);
  const _sfc_main$e = {
    __name: "ActionMenu",
    props: {
      // 是否可见
      visible: {
        type: Boolean,
        default: false
      },
      // 菜单项列表
      items: {
        type: Array,
        default: () => []
      },
      // 触发元素位置
      triggerRect: {
        type: Object,
        default: () => ({})
      },
      // 菜单位置：'default' 或 'bottom'
      position: {
        type: String,
        default: "default"
      }
    },
    emits: ["select", "close"],
    setup(__props, { expose: __expose, emit: __emit }) {
      __expose();
      const props = __props;
      const emit = __emit;
      const menuPositionStyle = vue.computed(() => {
        if (props.position === "bottom") {
          return {
            position: "fixed",
            bottom: "0",
            left: "0",
            right: "0",
            width: "100%"
          };
        }
        if (props.triggerRect && Object.keys(props.triggerRect).length > 0) {
          return {
            position: "absolute",
            top: `${props.triggerRect.bottom}px`,
            right: `${props.triggerRect.right}px`,
            transform: "translateX(50%)"
          };
        }
        return {
          position: "absolute",
          top: "90rpx",
          right: "20rpx"
        };
      });
      const handleSelect = (item) => {
        emit("select", item);
        close();
      };
      const close = () => {
        emit("close");
      };
      const __returned__ = { props, emit, menuPositionStyle, handleSelect, close, computed: vue.computed };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$e(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock(
      "view",
      {
        class: vue.normalizeClass(["action-menu-container", { "is-visible": $props.visible }])
      },
      [
        vue.createCommentVNode(" 遮罩层 "),
        vue.createElementVNode("view", {
          class: "mask",
          onClick: $setup.close
        }),
        vue.createCommentVNode(" 菜单面板 "),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["menu-panel", { "bottom-panel": $props.position === "bottom" }]),
            style: vue.normalizeStyle($setup.menuPositionStyle)
          },
          [
            vue.createCommentVNode(" 菜单项列表 "),
            vue.createElementVNode("view", { class: "menu-list" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($props.items, (item, index) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "menu-item",
                    key: index,
                    onClick: ($event) => $setup.handleSelect(item)
                  }, [
                    vue.createElementVNode(
                      "text",
                      { class: "item-icon fa-icon" },
                      vue.toDisplayString(item.icon),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "text",
                      { class: "item-text" },
                      vue.toDisplayString(item.text),
                      1
                      /* TEXT */
                    )
                  ], 8, ["onClick"]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ],
          6
          /* CLASS, STYLE */
        )
      ],
      2
      /* CLASS */
    );
  }
  const ActionMenu = /* @__PURE__ */ _export_sfc(_sfc_main$e, [["render", _sfc_render$e], ["__scopeId", "data-v-07544008"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/components/ActionMenu.vue"]]);
  class WebSocketClient {
    constructor() {
      this.socket = null;
      this.reconnectAttempts = 0;
      this.maxReconnectAttempts = 5;
      this.reconnectInterval = 3e3;
      this.messageListeners = [];
      this.connectionListeners = [];
      this.isConnecting = false;
    }
    // 建立连接
    connect() {
      if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
        formatAppLog("log", "at utils/websocket.js:17", "WebSocket连接已存在");
        return;
      }
      if (this.isConnecting) {
        formatAppLog("log", "at utils/websocket.js:22", "WebSocket正在连接中");
        return;
      }
      this.isConnecting = true;
      const token = getTokenFromStorage();
      if (!token) {
        formatAppLog("log", "at utils/websocket.js:30", "未找到登录令牌，WebSocket连接已取消");
        this.isConnecting = false;
        return;
      }
      const wsProtocol = window.location.protocol === "https:" ? "wss" : "ws";
      const baseUrl2 = "localhost:8888";
      const url = `${wsProtocol}://${baseUrl2}/ws?token=${token}`;
      try {
        this.socket = new WebSocket(url);
        this.socket.onopen = () => {
          formatAppLog("log", "at utils/websocket.js:47", "WebSocket连接已建立");
          this.reconnectAttempts = 0;
          this.isConnecting = false;
          this._notifyConnectionListeners(true);
        };
        this.socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this._notifyMessageListeners(data);
          } catch (error) {
            formatAppLog("error", "at utils/websocket.js:58", "解析WebSocket消息失败:", error);
          }
        };
        this.socket.onclose = () => {
          formatAppLog("log", "at utils/websocket.js:63", "WebSocket连接已关闭");
          this.isConnecting = false;
          this._notifyConnectionListeners(false);
          this._attemptReconnect();
        };
        this.socket.onerror = (error) => {
          formatAppLog("error", "at utils/websocket.js:70", "WebSocket错误:", error);
          this.isConnecting = false;
          this._notifyConnectionListeners(false);
        };
      } catch (error) {
        formatAppLog("error", "at utils/websocket.js:75", "创建WebSocket连接失败:", error);
        this.isConnecting = false;
        this._attemptReconnect();
      }
    }
    // 断开连接
    disconnect() {
      if (this.socket) {
        this.socket.close();
        this.socket = null;
      }
    }
    // 添加消息监听器
    addMessageListener(listener) {
      if (typeof listener === "function" && !this.messageListeners.includes(listener)) {
        this.messageListeners.push(listener);
      }
    }
    // 移除消息监听器
    removeMessageListener(listener) {
      const index = this.messageListeners.indexOf(listener);
      if (index !== -1) {
        this.messageListeners.splice(index, 1);
      }
    }
    // 添加连接状态监听器
    addConnectionListener(listener) {
      if (typeof listener === "function" && !this.connectionListeners.includes(listener)) {
        this.connectionListeners.push(listener);
      }
    }
    // 移除连接状态监听器
    removeConnectionListener(listener) {
      const index = this.connectionListeners.indexOf(listener);
      if (index !== -1) {
        this.connectionListeners.splice(index, 1);
      }
    }
    // 发送消息
    sendMessage(message) {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        if (typeof message === "object") {
          this.socket.send(JSON.stringify(message));
        } else {
          this.socket.send(message);
        }
        return true;
      } else {
        formatAppLog("error", "at utils/websocket.js:129", "WebSocket未连接，无法发送消息");
        return false;
      }
    }
    // 尝试重新连接
    _attemptReconnect() {
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        formatAppLog("log", "at utils/websocket.js:138", `尝试重新连接(${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
        setTimeout(() => {
          this.connect();
        }, this.reconnectInterval);
      } else {
        formatAppLog("log", "at utils/websocket.js:144", "达到最大重连次数，放弃重连");
      }
    }
    // 通知所有消息监听器
    _notifyMessageListeners(message) {
      this.messageListeners.forEach((listener) => {
        try {
          listener(message);
        } catch (error) {
          formatAppLog("error", "at utils/websocket.js:154", "消息监听器执行错误:", error);
        }
      });
    }
    // 通知所有连接监听器
    _notifyConnectionListeners(isConnected) {
      this.connectionListeners.forEach((listener) => {
        try {
          listener(isConnected);
        } catch (error) {
          formatAppLog("error", "at utils/websocket.js:165", "连接监听器执行错误:", error);
        }
      });
    }
  }
  const websocketClient = new WebSocketClient();
  class MessageNotification {
    constructor() {
      this.unreadCount = 0;
      this.refreshInterval = null;
      this.listeners = [];
      this.notificationEnabled = true;
      this.messageStore = null;
      this.lastNotificationTime = 0;
      this.pendingNotifications = [];
      this.notificationQueue = [];
      this.isProcessingQueue = false;
      try {
        const enabled = uni.getStorageSync("notificationEnabled");
        this.notificationEnabled = enabled !== false;
      } catch (error) {
        formatAppLog("error", "at utils/message-notification.js:26", "读取通知设置失败:", error);
      }
      this.debounceTimer = null;
    }
    /**
     * 初始化消息存储
     */
    initializeStore() {
      if (!this.messageStore) {
        try {
          this.messageStore = useMessageStore();
        } catch (error) {
          formatAppLog("error", "at utils/message-notification.js:41", "初始化消息存储失败:", error);
        }
      }
      return this.messageStore;
    }
    /**
     * 开始轮询获取未读消息数
     * @param {number} interval - 轮询间隔，单位毫秒，默认60秒
     */
    startPolling(interval = 6e4) {
      this.stopPolling();
      this.refresh();
      this.refreshInterval = setInterval(() => {
        this.refresh();
      }, interval);
      formatAppLog("log", "at utils/message-notification.js:62", "开始轮询未读消息数，间隔:", interval);
    }
    /**
     * 停止轮询
     */
    stopPolling() {
      if (this.refreshInterval) {
        clearInterval(this.refreshInterval);
        this.refreshInterval = null;
        formatAppLog("log", "at utils/message-notification.js:72", "停止轮询未读消息数");
      }
    }
    /**
     * 获取当前用户ID
     * @private
     * @returns {string|null} 当前用户ID
     */
    getCurrentUserId() {
      var _a;
      try {
        const userStore = useUserStore();
        return (_a = userStore.userInfo) == null ? void 0 : _a.id;
      } catch (error) {
        formatAppLog("error", "at utils/message-notification.js:86", "获取当前用户ID失败:", error);
        return null;
      }
    }
    /**
     * 刷新未读消息数量
     * @returns {Promise<number>} 未读消息数量
     */
    async refresh() {
      try {
        const currentUserId = this.getCurrentUserId();
        if (!currentUserId) {
          this.updateUnreadCount(0);
          return 0;
        }
        const messageStore = this.initializeStore();
        if (messageStore) {
          try {
            await messageStore.refreshTotalUnreadCount();
            this.unreadCount = messageStore.totalUnreadCount;
            this.notifyListeners();
            return this.unreadCount;
          } catch (storeError) {
            formatAppLog("error", "at utils/message-notification.js:118", "从消息存储获取未读消息数失败:", storeError);
          }
        }
        const count = await getTotalUnreadMessageCount();
        this.updateUnreadCount(count || 0);
        return this.unreadCount;
      } catch (error) {
        formatAppLog("error", "at utils/message-notification.js:131", "获取未读消息数量失败:", error);
        return this.unreadCount;
      }
    }
    /**
     * 更新未读消息数
     * @param {number} count 未读消息数
     */
    updateUnreadCount(count) {
      if (this.unreadCount !== count) {
        formatAppLog("log", "at utils/message-notification.js:143", "更新未读消息数:", count);
        this.unreadCount = count;
        const messageStore = this.initializeStore();
        if (messageStore) {
          messageStore.updateTotalUnreadCount(count);
        }
        this.notifyListeners();
      }
    }
    /**
     * 获取当前未读消息数量
     * @returns {number} 未读消息数量
     */
    getUnreadCount() {
      return this.unreadCount;
    }
    /**
     * 添加未读消息数量变化监听器
     * @param {Function} listener - 监听器函数，参数为未读消息数量
     */
    addListener(listener) {
      if (typeof listener === "function" && !this.listeners.includes(listener)) {
        this.listeners.push(listener);
      }
    }
    /**
     * 移除未读消息数量变化监听器
     * @param {Function} listener - 监听器函数
     */
    removeListener(listener) {
      const index = this.listeners.indexOf(listener);
      if (index !== -1) {
        this.listeners.splice(index, 1);
      }
    }
    /**
     * 清除所有监听器
     */
    clearListeners() {
      this.listeners = [];
    }
    /**
     * 通知所有监听器
     */
    notifyListeners() {
      this.listeners.forEach((listener) => {
        try {
          listener(this.unreadCount);
        } catch (error) {
          formatAppLog("error", "at utils/message-notification.js:201", "执行消息通知监听器出错:", error);
        }
      });
      uni.$emit("unreadMessageCountChanged", this.unreadCount);
    }
    /**
     * 处理接收到的新消息
     * @param {Object} message - 收到的消息对象
     */
    handleNewMessage(message) {
      const messageStore = this.initializeStore();
      if (messageStore) {
        const handled = messageStore.handleNewMessage(message);
        if (handled) {
          return;
        }
      }
      this.updateUnreadCount(this.unreadCount + 1);
      if (this.notificationEnabled) {
        this.showMessageNotification(message);
      }
    }
    /**
     * 显示消息通知
     * @param {Object} message - 消息对象
     */
    showMessageNotification(message) {
      if (!message)
        return;
      try {
        this.notificationQueue.push(message);
        this.processNotificationQueue();
      } catch (error) {
        formatAppLog("error", "at utils/message-notification.js:248", "显示消息通知失败:", error);
      }
    }
    /**
     * 处理通知队列，确保通知按顺序显示且不重叠
     */
    processNotificationQueue() {
      if (this.isProcessingQueue)
        return;
      this.isProcessingQueue = true;
      const processNext = () => {
        var _a, _b;
        if (this.notificationQueue.length === 0) {
          this.isProcessingQueue = false;
          return;
        }
        const message = this.notificationQueue.shift();
        const senderName = ((_a = message.sender) == null ? void 0 : _a.nickname) || ((_b = message.sender) == null ? void 0 : _b.username) || "新消息";
        let content = "";
        if (message.contentType === "text") {
          content = message.content;
        } else if (message.contentType === "image") {
          content = "[图片]";
        } else if (message.contentType === "voice" || message.contentType === "audio") {
          content = "[语音]";
        } else if (message.contentType === "video") {
          content = "[视频]";
        } else if (message.contentType === "file") {
          content = "[文件]";
        } else {
          content = "[消息]";
        }
        uni.showToast({
          title: `${senderName}: ${content}`,
          icon: "none",
          duration: 3e3,
          position: "top",
          success: () => {
            setTimeout(processNext, 3200);
          },
          fail: () => {
            processNext();
          }
        });
        this.playNotificationSound();
        uni.vibrateShort({
          success: function() {
          }
        });
      };
      processNext();
    }
    /**
     * 播放通知声音
     */
    playNotificationSound() {
      try {
        const innerAudioContext = uni.createInnerAudioContext();
        innerAudioContext.src = "/static/sounds/notification.mp3";
        innerAudioContext.play();
      } catch (error) {
        formatAppLog("error", "at utils/message-notification.js:325", "播放通知声音失败:", error);
      }
    }
    /**
     * 设置是否启用消息通知
     * @param {boolean} enabled - 是否启用
     */
    setNotificationEnabled(enabled) {
      this.notificationEnabled = enabled;
      const messageStore = this.initializeStore();
      if (messageStore) {
        messageStore.toggleNotifications(enabled);
      } else {
        uni.setStorageSync("notificationEnabled", enabled);
      }
    }
    /**
     * 获取通知启用状态
     * @returns {boolean} 是否启用通知
     */
    isNotificationEnabled() {
      return this.notificationEnabled;
    }
  }
  const messageNotification = new MessageNotification();
  const _sfc_main$d = {
    __name: "message-list",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const messageStore = useMessageStore();
      const isLoading = vue.ref(true);
      const isLoggedIn = vue.ref(true);
      const searchKeyword = vue.ref("");
      const showActionMenu = vue.ref(false);
      const lastRefreshTime = vue.ref(Date.now());
      const refreshingDown = vue.ref(false);
      const loadingMore = vue.ref(false);
      const skeletonRows = vue.ref(Array(5).fill(0));
      const showSkeletonLoader = vue.ref(true);
      const currentSlideIndex = vue.ref(-1);
      const swipeWidth = vue.ref(180);
      const touchStartX = vue.ref(0);
      const touchEndX = vue.ref(0);
      const actionMenuItems = [
        { id: "add_friend", text: "添加好友", icon: "👤" },
        { id: "create_group", text: "创建群聊", icon: "👥" },
        { id: "join_group", text: "加入群聊", icon: "🔑" }
      ];
      const conversationList = vue.computed(() => {
        const allConversations = messageStore.formattedConversations;
        if (searchKeyword.value) {
          const keyword = searchKeyword.value.toLowerCase();
          return allConversations.filter((conversation) => {
            const nameMatch = conversation.name && conversation.name.toLowerCase().includes(keyword);
            const contentMatch = conversation.lastMessage && conversation.lastMessage.content && conversation.lastMessage.content.toLowerCase().includes(keyword);
            return nameMatch || contentMatch;
          });
        }
        return allConversations;
      });
      const totalUnreadCount = vue.computed(() => {
        return messageStore.totalUnreadCount;
      });
      const checkLoginStatus = () => {
        const hasToken = !!getTokenFromStorage();
        isLoggedIn.value = hasToken;
        return hasToken;
      };
      const fetchConversations = async (showLoading = true, forceRefresh = false) => {
        if (showLoading) {
          isLoading.value = true;
        }
        if (!checkLoginStatus()) {
          formatAppLog("log", "at pages/message-list/message-list.vue:84", "用户未登录，无法获取会话列表");
          isLoading.value = false;
          if (refreshingDown.value) {
            uni.stopPullDownRefresh();
            refreshingDown.value = false;
          }
          return;
        }
        try {
          await messageStore.fetchConversationsAndUpdateUnread(forceRefresh);
          formatAppLog("log", "at pages/message-list/message-list.vue:95", "获取会话列表成功:", messageStore.conversations.length + "条会话");
          if (forceRefresh) {
            uni.showToast({
              title: "已更新最新会话",
              icon: "success",
              duration: 1500
            });
          }
        } catch (error) {
          formatAppLog("error", "at pages/message-list/message-list.vue:106", "获取会话列表失败:", error);
          if (error.code !== 401) {
            uni.showToast({
              title: "获取会话列表失败，请下拉刷新重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
          if (refreshingDown.value) {
            uni.stopPullDownRefresh();
            refreshingDown.value = false;
          }
          showSkeletonLoader.value = false;
        }
      };
      const handleWebSocketMessage = (message) => {
        formatAppLog("log", "at pages/message-list/message-list.vue:127", "收到WebSocket消息:", message);
        messageStore.handleNewMessage(message);
      };
      const setupWebSocket = () => {
        if (checkLoginStatus()) {
          websocketClient.connect();
          websocketClient.addMessageListener(handleWebSocketMessage);
        }
      };
      const cleanupWebSocket = () => {
        if (checkLoginStatus()) {
          websocketClient.removeMessageListener(handleWebSocketMessage);
        }
      };
      const markAsRead = async (conversation) => {
        try {
          await messageStore.markConversationAsRead(conversation.type, conversation.targetId);
        } catch (error) {
          formatAppLog("error", "at pages/message-list/message-list.vue:157", "标记会话已读失败:", error);
        }
      };
      const handleDeleteConversation = async (conversation, e) => {
        e && e.stopPropagation();
        try {
          uni.showModal({
            title: "删除会话",
            content: "确定要删除此会话吗？",
            success: async (res) => {
              if (res.confirm) {
                uni.showLoading({
                  title: "删除中..."
                });
                await deleteConversation(conversation.type, conversation.targetId);
                const updatedConversations = messageStore.conversations.filter(
                  (item) => !(item.type === conversation.type && item.targetId === conversation.targetId)
                );
                messageStore.updateFromConversations(updatedConversations);
                uni.hideLoading();
                uni.showToast({
                  title: "已删除会话",
                  icon: "success"
                });
              }
            }
          });
        } catch (error) {
          uni.hideLoading();
          formatAppLog("error", "at pages/message-list/message-list.vue:198", "删除会话失败:", error);
          uni.showToast({
            title: "删除会话失败",
            icon: "none"
          });
        }
      };
      const handlePinConversation = (conversation, e) => {
        e && e.stopPropagation();
        uni.showToast({
          title: "置顶功能即将上线",
          icon: "none"
        });
      };
      const handleMuteConversation = (conversation, e) => {
        e && e.stopPropagation();
        uni.showToast({
          title: "静音功能即将上线",
          icon: "none"
        });
      };
      const enterChatroom = async (conversation) => {
        currentSlideIndex.value = -1;
        if (conversation.unreadCount > 0) {
          await markAsRead(conversation);
        }
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${conversation.targetId}&targetName=${conversation.name}&avatar=${encodeURIComponent(conversation.avatar)}&type=${conversation.type}`
        });
      };
      const openActionMenu = () => {
        showActionMenu.value = true;
      };
      const handleMenuAction = (item) => {
        formatAppLog("log", "at pages/message-list/message-list.vue:253", "选择了菜单项:", item);
        switch (item.id) {
          case "add_friend":
            uni.navigateTo({
              url: "/pages/add-contact/add-contact"
            });
            break;
          case "create_group":
            uni.navigateTo({
              url: "/pages/group/create-group"
            });
            break;
          case "join_group":
            uni.navigateTo({
              url: "/pages/group/join-group"
            });
            break;
          default:
            formatAppLog("log", "at pages/message-list/message-list.vue:272", "未知的菜单选项:", item.id);
        }
      };
      const clearSearch = () => {
        searchKeyword.value = "";
      };
      const handlePullDownRefresh = () => {
        refreshingDown.value = true;
        fetchConversations(false, true);
      };
      const handleReachBottom = () => {
      };
      const handleTouchStart = (index, event) => {
        touchStartX.value = event.touches[0].clientX;
        if (currentSlideIndex.value !== -1 && currentSlideIndex.value !== index) {
          currentSlideIndex.value = -1;
        }
      };
      const handleTouchMove = (index, event) => {
        touchEndX.value = event.touches[0].clientX;
      };
      const handleTouchEnd = (index, event) => {
        const swipeDistance = touchStartX.value - touchEndX.value;
        if (swipeDistance > 50) {
          currentSlideIndex.value = index;
        } else if (swipeDistance < -50) {
          currentSlideIndex.value = -1;
        }
        touchStartX.value = 0;
        touchEndX.value = 0;
      };
      const closeAllSlideMenu = () => {
        currentSlideIndex.value = -1;
      };
      const getAvatarUrl = (avatar) => {
        return avatar ? getFullImageUrl(avatar, baseUrl) : "/static/default-avatar.png";
      };
      const formatLastMessage2 = (message) => {
        if (!message)
          return "";
        if (message.contentType === "text") {
          return message.content;
        } else if (message.contentType === "image") {
          return "[图片]";
        } else if (message.contentType === "voice") {
          return "[语音]";
        } else if (message.contentType === "video") {
          return "[视频]";
        } else if (message.contentType === "file") {
          return "[文件]";
        } else if (message.contentType === "audio") {
          return "[音频]";
        } else {
          return "[消息]";
        }
      };
      const formatTime2 = (timeString) => {
        if (!timeString)
          return "";
        const now2 = /* @__PURE__ */ new Date();
        const date = new Date(timeString);
        const isToday = now2.toDateString() === date.toDateString();
        const yesterday = new Date(now2);
        yesterday.setDate(now2.getDate() - 1);
        const isYesterday = yesterday.toDateString() === date.toDateString();
        const daysDiff = Math.floor((now2 - date) / (1e3 * 60 * 60 * 24));
        const isThisWeek = daysDiff < 7;
        if (isToday) {
          return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
        } else if (isYesterday) {
          return "昨天";
        } else if (isThisWeek) {
          const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
          return weekdays[date.getDay()];
        } else {
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
      };
      vue.onMounted(() => {
        uni.setNavigationBarTitle({
          title: "消息"
        });
        showSkeletonLoader.value = true;
        setTimeout(() => {
          const cachedData = uni.getStorageSync("conversationsCache");
          if (cachedData && cachedData.data && cachedData.data.length > 0) {
            messageStore.updateFromConversations(cachedData.data);
            isLoading.value = false;
          }
          fetchConversations();
        }, 300);
        setupWebSocket();
        messageNotification.startPolling(3e4);
      });
      vue.onUnmounted(() => {
        cleanupWebSocket();
      });
      __expose({
        onPullDownRefresh: handlePullDownRefresh,
        onReachBottom: handleReachBottom,
        onShow() {
          const loggedIn = checkLoginStatus();
          if (loggedIn) {
            const now2 = Date.now();
            if (now2 - lastRefreshTime.value > 1e4) {
              fetchConversations(false);
              lastRefreshTime.value = now2;
            }
          }
          if (loggedIn && !websocketClient.isConnected) {
            setupWebSocket();
          }
        }
      });
      const __returned__ = { userStore, messageStore, isLoading, isLoggedIn, searchKeyword, showActionMenu, lastRefreshTime, refreshingDown, loadingMore, skeletonRows, showSkeletonLoader, currentSlideIndex, swipeWidth, touchStartX, touchEndX, actionMenuItems, conversationList, totalUnreadCount, checkLoginStatus, fetchConversations, handleWebSocketMessage, setupWebSocket, cleanupWebSocket, markAsRead, handleDeleteConversation, handlePinConversation, handleMuteConversation, enterChatroom, openActionMenu, handleMenuAction, clearSearch, handlePullDownRefresh, handleReachBottom, handleTouchStart, handleTouchMove, handleTouchEnd, closeAllSlideMenu, getAvatarUrl, formatLastMessage: formatLastMessage2, formatTime: formatTime2, ref: vue.ref, onMounted: vue.onMounted, onUnmounted: vue.onUnmounted, computed: vue.computed, nextTick: vue.nextTick, provide: vue.provide, get useUserStore() {
        return useUserStore;
      }, get ensureAuthenticated() {
        return ensureAuthenticated;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get getFullImageUrl() {
        return getFullImageUrl;
      }, get baseUrl() {
        return baseUrl;
      }, get markConversationAsRead() {
        return markConversationAsRead;
      }, get deleteConversation() {
        return deleteConversation;
      }, ActionMenu, get websocketClient() {
        return websocketClient;
      }, CustomTabBar, get useMessageStore() {
        return useMessageStore;
      }, get messageNotification() {
        return messageNotification;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$d(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b, _c, _d;
    return vue.openBlock(), vue.createElementBlock("view", { class: "message-list-container tabbar-page-fix" }, [
      vue.createCommentVNode(" 自定义导航栏 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", {
          class: "user-info",
          onClick: _cache[0] || (_cache[0] = () => _ctx.uni.navigateTo({ url: "/pages/settings/settings" }))
        }, [
          vue.createElementVNode("image", {
            class: "user-avatar",
            src: $setup.getAvatarUrl((_a = $setup.userStore.userInfo) == null ? void 0 : _a.avatarUrl),
            mode: "aspectFill"
          }, null, 8, ["src"]),
          vue.createElementVNode("view", { class: "user-details" }, [
            vue.createElementVNode(
              "text",
              { class: "user-name" },
              vue.toDisplayString(((_b = $setup.userStore.userInfo) == null ? void 0 : _b.nickname) || ((_c = $setup.userStore.userInfo) == null ? void 0 : _c.username) || "未登录"),
              1
              /* TEXT */
            ),
            vue.createElementVNode(
              "text",
              { class: "user-bio" },
              vue.toDisplayString(((_d = $setup.userStore.userInfo) == null ? void 0 : _d.bio) || "点击编辑个人资料"),
              1
              /* TEXT */
            )
          ])
        ]),
        vue.createElementVNode("view", { class: "title" }, "消息"),
        vue.createElementVNode("view", { class: "header-right" }, [
          vue.createElementVNode("view", {
            class: "add-icon",
            onClick: $setup.openActionMenu
          }, [
            vue.createElementVNode("text", { class: "fa-icon" }, "➕")
          ])
        ])
      ]),
      vue.createCommentVNode(" 搜索栏 "),
      vue.createElementVNode("view", { class: "search-bar" }, [
        vue.createElementVNode("view", { class: "search-input-container" }, [
          vue.createElementVNode("text", { class: "fa-icon search-icon" }, "🔍"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              class: "search-input",
              type: "text",
              placeholder: "搜索会话",
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.searchKeyword = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.searchKeyword]
          ]),
          $setup.searchKeyword ? (vue.openBlock(), vue.createElementBlock("text", {
            key: 0,
            class: "clear-btn",
            onClick: $setup.clearSearch
          }, "❌")) : vue.createCommentVNode("v-if", true)
        ])
      ]),
      vue.createCommentVNode(" 未读消息总数提示 "),
      $setup.totalUnreadCount > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "total-unread"
      }, [
        vue.createElementVNode(
          "text",
          null,
          "您有 " + vue.toDisplayString($setup.totalUnreadCount) + " 条未读消息",
          1
          /* TEXT */
        )
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading && $setup.conversationList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 1,
        class: "loading-container"
      }, [
        vue.createElementVNode("view", { class: "loading-spinner" }),
        vue.createElementVNode("text", { class: "loading-text" }, "加载中...")
      ])) : !$setup.isLoggedIn ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 未登录状态 "),
          vue.createElementVNode("view", { class: "not-logged-in" }, [
            vue.createElementVNode("text", { class: "login-prompt" }, "您尚未登录"),
            vue.createElementVNode("button", {
              class: "login-btn",
              onClick: _cache[2] || (_cache[2] = () => _ctx.uni.navigateTo({ url: "/pages/login/login" }))
            }, " 立即登录 ")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : $setup.conversationList.length === 0 ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 3 },
        [
          vue.createCommentVNode(" 已登录但会话为空 "),
          vue.createElementVNode("view", { class: "empty-container" }, [
            vue.createElementVNode(
              "text",
              { class: "empty-text" },
              vue.toDisplayString($setup.searchKeyword ? "未找到匹配的会话" : "暂无会话"),
              1
              /* TEXT */
            ),
            !$setup.searchKeyword ? (vue.openBlock(), vue.createElementBlock("button", {
              key: 0,
              class: "add-btn",
              onClick: _cache[3] || (_cache[3] = () => _ctx.uni.navigateTo({ url: "/pages/contacts/contacts" }))
            }, " 查看联系人 ")) : vue.createCommentVNode("v-if", true)
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 4 },
        [
          vue.createCommentVNode(" 会话列表 "),
          vue.createElementVNode("view", {
            class: "conversation-list",
            onClick: $setup.closeAllSlideMenu
          }, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.conversationList, (conversation, index) => {
                var _a2;
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "conversation-item-wrapper",
                  key: index,
                  onTouchstart: (e) => $setup.handleTouchStart(index, e),
                  onTouchmove: (e) => $setup.handleTouchMove(index, e),
                  onTouchend: (e) => $setup.handleTouchEnd(index, e)
                }, [
                  vue.createElementVNode("view", {
                    class: vue.normalizeClass(["conversation-item", { "slide-open": $setup.currentSlideIndex === index }]),
                    onClick: vue.withModifiers(($event) => $setup.enterChatroom(conversation), ["stop"])
                  }, [
                    vue.createElementVNode("view", { class: "left" }, [
                      vue.createElementVNode("view", { class: "avatar-container" }, [
                        vue.createElementVNode("image", {
                          class: "avatar",
                          src: $setup.getAvatarUrl(conversation.avatar),
                          mode: "aspectFill"
                        }, null, 8, ["src"]),
                        conversation.unreadCount > 0 ? (vue.openBlock(), vue.createElementBlock(
                          "view",
                          {
                            key: 0,
                            class: "badge"
                          },
                          vue.toDisplayString(conversation.unreadCount > 99 ? "99+" : conversation.unreadCount),
                          1
                          /* TEXT */
                        )) : vue.createCommentVNode("v-if", true)
                      ]),
                      vue.createElementVNode("view", { class: "info" }, [
                        vue.createElementVNode("view", { class: "name-time" }, [
                          vue.createElementVNode(
                            "text",
                            { class: "name" },
                            vue.toDisplayString(conversation.name),
                            1
                            /* TEXT */
                          ),
                          vue.createElementVNode(
                            "text",
                            { class: "time" },
                            vue.toDisplayString($setup.formatTime((_a2 = conversation.lastMessage) == null ? void 0 : _a2.createdAt)),
                            1
                            /* TEXT */
                          )
                        ]),
                        vue.createElementVNode(
                          "text",
                          { class: "message" },
                          vue.toDisplayString($setup.formatLastMessage(conversation.lastMessage)),
                          1
                          /* TEXT */
                        )
                      ])
                    ])
                  ], 10, ["onClick"]),
                  vue.createCommentVNode(" 滑动显示的删除按钮 "),
                  vue.createElementVNode(
                    "view",
                    {
                      class: vue.normalizeClass(["slide-actions", { "slide-actions-show": $setup.currentSlideIndex === index }])
                    },
                    [
                      vue.createElementVNode("button", {
                        class: "delete-action",
                        onClick: vue.withModifiers(($event) => $setup.handleDeleteConversation(conversation, $event), ["stop"])
                      }, [
                        vue.createCommentVNode(' <text class="fa-icon">&#xf1f8;</text> '),
                        vue.createElementVNode("text", null, "删除")
                      ], 8, ["onClick"])
                    ],
                    2
                    /* CLASS */
                  )
                ], 40, ["onTouchstart", "onTouchmove", "onTouchend"]);
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )),
      vue.createCommentVNode(" 引入ActionMenu组件 "),
      vue.createVNode($setup["ActionMenu"], {
        visible: $setup.showActionMenu,
        items: $setup.actionMenuItems,
        onSelect: $setup.handleMenuAction,
        onClose: _cache[4] || (_cache[4] = ($event) => $setup.showActionMenu = false)
      }, null, 8, ["visible"]),
      vue.createCommentVNode(" 自定义底部标签栏 "),
      vue.createVNode($setup["CustomTabBar"], {
        currentIndex: 0,
        class: "tab-bar-fixed"
      })
    ]);
  }
  const PagesMessageListMessageList = /* @__PURE__ */ _export_sfc(_sfc_main$d, [["render", _sfc_render$d], ["__scopeId", "data-v-35638158"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/message-list/message-list.vue"]]);
  const searchUsers = (keyword) => {
    return request({
      url: `/friendships/search?keyword=${encodeURIComponent(keyword)}`,
      method: "GET"
    });
  };
  const sendFriendRequest = (targetUserId, message = "") => {
    const preciseId = JSON.stringify(targetUserId).replace(/^"|"$/g, "");
    return request({
      url: "/friendships/request",
      method: "POST",
      data: {
        targetUserId: preciseId,
        message
      }
    });
  };
  const handleFriendRequest = (requestId, action) => {
    const preciseId = JSON.stringify(requestId).replace(/^"|"$/g, "");
    return request({
      url: "/friendships/handle",
      method: "POST",
      data: {
        requestId: preciseId,
        action
      }
    });
  };
  const acceptFriendRequest = (requestId) => {
    return handleFriendRequest(requestId, "accept");
  };
  const rejectFriendRequest = (requestId) => {
    return handleFriendRequest(requestId, "reject");
  };
  const deleteFriend = (friendId) => {
    const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, "");
    return request({
      url: "/friendships/delete",
      method: "POST",
      data: {
        friendId: preciseId
      }
    });
  };
  const getFriendList = () => {
    return request({
      url: "/friendships/list",
      method: "GET"
    });
  };
  const getFriendRequests = () => {
    return request({
      url: "/friendships/requests",
      method: "GET"
    });
  };
  const updateFriendshipStatus = (friendId, status) => {
    const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, "");
    return request({
      url: "/friendships/update-status",
      method: "POST",
      data: {
        friendId: preciseId,
        status
      }
    });
  };
  const updateFriendNote = (friendId, note) => {
    const preciseId = JSON.stringify(friendId).replace(/^"|"$/g, "");
    return request({
      url: "/friendships/update-note",
      method: "POST",
      data: {
        friendId: preciseId,
        note
      }
    });
  };
  const _sfc_main$c = {
    __name: "contacts",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const isLoading = vue.ref(true);
      const isLoggedIn = vue.ref(true);
      const friendList = vue.ref([]);
      const friendRequests = vue.ref([]);
      const groupList = vue.ref([]);
      const activeTab = vue.ref("friends");
      const searchKeyword = vue.ref("");
      const showActionMenu = vue.ref(false);
      const checkLoginStatus = () => {
        const hasToken = !!getTokenFromStorage();
        isLoggedIn.value = hasToken;
        return hasToken;
      };
      const getFriends = async () => {
        try {
          isLoading.value = true;
          if (!checkLoginStatus()) {
            formatAppLog("log", "at pages/contacts/contacts.vue:36", "用户未登录，无法获取好友列表");
            isLoading.value = false;
            return;
          }
          const result = await getFriendList();
          friendList.value = result || [];
          formatAppLog("log", "at pages/contacts/contacts.vue:43", "获取好友列表成功", friendList.value);
        } catch (error) {
          formatAppLog("error", "at pages/contacts/contacts.vue:45", "获取好友列表失败:", error);
          if (error.code !== 401) {
            uni.showToast({
              title: "获取好友列表失败，请下拉刷新重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      const getRequests = async () => {
        try {
          isLoading.value = true;
          if (!checkLoginStatus()) {
            formatAppLog("log", "at pages/contacts/contacts.vue:67", "用户未登录，无法获取好友请求");
            isLoading.value = false;
            return;
          }
          const result = await getFriendRequests();
          friendRequests.value = result || [];
          formatAppLog("log", "at pages/contacts/contacts.vue:74", "获取好友请求成功", friendRequests.value);
        } catch (error) {
          formatAppLog("error", "at pages/contacts/contacts.vue:76", "获取好友请求失败:", error);
          if (error.code !== 401) {
            uni.showToast({
              title: "获取好友请求失败，请下拉刷新重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      const getGroups = async () => {
        try {
          isLoading.value = true;
          if (!checkLoginStatus()) {
            formatAppLog("log", "at pages/contacts/contacts.vue:98", "用户未登录，无法获取群聊列表");
            isLoading.value = false;
            return;
          }
          const result = await getUserGroups();
          groupList.value = result || [];
          formatAppLog("log", "at pages/contacts/contacts.vue:105", "获取群聊列表成功", groupList.value);
        } catch (error) {
          formatAppLog("error", "at pages/contacts/contacts.vue:107", "获取群聊列表失败:", error);
          if (error.code !== 401) {
            uni.showToast({
              title: "获取群聊列表失败，请下拉刷新重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      const loadData = () => {
        if (activeTab.value === "requests") {
          getRequests();
        } else if (activeTab.value === "groups") {
          getGroups();
        } else {
          getFriends();
        }
      };
      const handleRequest = async (requestId, action) => {
        try {
          await handleFriendRequest(requestId, action);
          uni.showToast({
            title: action === "accept" ? "已接受好友请求" : "已拒绝好友请求",
            icon: "success"
          });
          await getRequests();
          if (action === "accept") {
            await getFriends();
          }
        } catch (error) {
          formatAppLog("error", "at pages/contacts/contacts.vue:153", "处理好友请求失败:", error);
          uni.showToast({
            title: "操作失败，请稍后重试",
            icon: "none"
          });
        }
      };
      const navigateToFriendDetail = (friend) => {
        const preciseId = JSON.stringify(friend.id).replace(/^"|"$/g, "");
        uni.navigateTo({
          url: `/pages/friend-setting/friend-setting?id=${preciseId}`
        });
      };
      const startChatWithFriend = (friend) => {
        const preciseId = JSON.stringify(friend.id).replace(/^"|"$/g, "");
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${friend.nickname || friend.username}&avatar=${encodeURIComponent(friend.avatarUrl || "/static/default-avatar.png")}&type=private`
        });
      };
      const navigateToGroupDetail = (group) => {
        const preciseId = JSON.stringify(group.id).replace(/^"|"$/g, "");
        uni.navigateTo({
          url: `/pages/group-setting/group-setting?id=${preciseId}`
        });
      };
      const startGroupChat = (group) => {
        const preciseId = JSON.stringify(group.id).replace(/^"|"$/g, "");
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${group.name}&avatar=${encodeURIComponent(group.avatarUrl || "/static/default-group.png")}&type=group`
        });
      };
      const navigateToAddContact = () => {
        uni.navigateTo({
          url: "/pages/add-contact/add-contact"
        });
      };
      const navigateToCreateGroup = () => {
        uni.navigateTo({
          url: "/pages/group/create-group"
        });
      };
      const switchTab = (tab) => {
        activeTab.value = tab;
        loadData();
      };
      const filteredFriendList = vue.computed(() => {
        if (!searchKeyword.value)
          return friendList.value;
        return friendList.value.filter((friend) => {
          const name = (friend.nickname || friend.username || "").toLowerCase();
          return name.includes(searchKeyword.value.toLowerCase());
        });
      });
      const filteredGroupList = vue.computed(() => {
        if (!searchKeyword.value)
          return groupList.value;
        return groupList.value.filter((group) => {
          const name = (group.name || "").toLowerCase();
          return name.includes(searchKeyword.value.toLowerCase());
        });
      });
      const clearSearch = () => {
        searchKeyword.value = "";
      };
      const formatTime2 = (timeString) => {
        if (!timeString)
          return "";
        const now2 = /* @__PURE__ */ new Date();
        const date = new Date(timeString);
        const isToday = now2.toDateString() === date.toDateString();
        const yesterday = new Date(now2);
        yesterday.setDate(now2.getDate() - 1);
        const isYesterday = yesterday.toDateString() === date.toDateString();
        if (isToday) {
          return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
        } else if (isYesterday) {
          return "昨天";
        } else {
          return `${date.getMonth() + 1}/${date.getDate()}`;
        }
      };
      const getAvatarUrl = (url) => {
        if (!url)
          return "/static/default-avatar.png";
        return getFullImageUrl(url, baseUrl);
      };
      const actionMenuItems = [
        { id: "add_friend", text: "添加好友", icon: "👤" },
        { id: "create_group", text: "创建群聊", icon: "👥" },
        { id: "join_group", text: "加入群聊", icon: "🔑" }
      ];
      const handleMenuSelect = (item) => {
        switch (item.id) {
          case "add_friend":
            uni.navigateTo({ url: "/pages/add-contact/add-contact" });
            break;
          case "create_group":
            uni.navigateTo({ url: "/pages/group/create-group" });
            break;
          case "join_group":
            uni.navigateTo({ url: "/pages/group/join-group" });
            break;
        }
      };
      const closeActionMenu = () => {
        showActionMenu.value = false;
      };
      vue.onMounted(() => {
        loadData();
      });
      vue.onUnmounted(() => {
      });
      __expose({
        onPullDownRefresh() {
          loadData();
        }
      });
      const __returned__ = { userStore, isLoading, isLoggedIn, friendList, friendRequests, groupList, activeTab, searchKeyword, showActionMenu, checkLoginStatus, getFriends, getRequests, getGroups, loadData, handleRequest, navigateToFriendDetail, startChatWithFriend, navigateToGroupDetail, startGroupChat, navigateToAddContact, navigateToCreateGroup, switchTab, filteredFriendList, filteredGroupList, clearSearch, formatTime: formatTime2, getAvatarUrl, actionMenuItems, handleMenuSelect, closeActionMenu, ref: vue.ref, onMounted: vue.onMounted, computed: vue.computed, onUnmounted: vue.onUnmounted, get useUserStore() {
        return useUserStore;
      }, get ensureAuthenticated() {
        return ensureAuthenticated;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get getFriendList() {
        return getFriendList;
      }, get getFriendRequests() {
        return getFriendRequests;
      }, get handleFriendRequest() {
        return handleFriendRequest;
      }, get deleteFriend() {
        return deleteFriend;
      }, get acceptFriendRequest() {
        return acceptFriendRequest;
      }, get rejectFriendRequest() {
        return rejectFriendRequest;
      }, get getUserGroups() {
        return getUserGroups;
      }, get getFullImageUrl() {
        return getFullImageUrl;
      }, get baseUrl() {
        return baseUrl;
      }, CustomTabBar, ActionMenu };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$c(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "contacts-container tabbar-page-fix" }, [
      vue.createCommentVNode(" 标题栏 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", { class: "title" }, "联系人"),
        vue.createElementVNode("view", { class: "header-right" }, [
          vue.createElementVNode("text", {
            class: "fa-icon",
            onClick: _cache[0] || (_cache[0] = ($event) => $setup.showActionMenu = true)
          }, "➕")
        ])
      ]),
      vue.createCommentVNode(" 标签页切换 "),
      vue.createElementVNode("view", { class: "tabs" }, [
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeTab === "friends" }]),
            onClick: _cache[1] || (_cache[1] = ($event) => $setup.switchTab("friends"))
          },
          " 好友 ",
          2
          /* CLASS */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeTab === "groups" }]),
            onClick: _cache[2] || (_cache[2] = ($event) => $setup.switchTab("groups"))
          },
          " 群聊 ",
          2
          /* CLASS */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeTab === "requests" }]),
            onClick: _cache[3] || (_cache[3] = ($event) => $setup.switchTab("requests"))
          },
          [
            vue.createTextVNode(" 请求 "),
            $setup.friendRequests.length > 0 ? (vue.openBlock(), vue.createElementBlock(
              "text",
              {
                key: 0,
                class: "badge"
              },
              vue.toDisplayString($setup.friendRequests.length),
              1
              /* TEXT */
            )) : vue.createCommentVNode("v-if", true)
          ],
          2
          /* CLASS */
        )
      ]),
      vue.createCommentVNode(" 搜索栏 "),
      $setup.activeTab === "friends" || $setup.activeTab === "groups" ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "search-bar"
      }, [
        vue.createElementVNode("view", { class: "search-input-container" }, [
          vue.createElementVNode("text", { class: "fa-icon search-icon" }, "🔍"),
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              class: "search-input",
              type: "text",
              placeholder: "搜索联系人",
              "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.searchKeyword = $event)
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.searchKeyword]
          ]),
          $setup.searchKeyword ? (vue.openBlock(), vue.createElementBlock("text", {
            key: 0,
            class: "clear-btn",
            onClick: $setup.clearSearch
          }, "❌")) : vue.createCommentVNode("v-if", true)
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 1,
        class: "loading-container"
      }, [
        vue.createElementVNode("view", { class: "loading-spinner" }),
        vue.createElementVNode("text", { class: "loading-text" }, "加载中...")
      ])) : !$setup.isLoggedIn ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 未登录状态 "),
          vue.createElementVNode("view", { class: "not-logged-in" }, [
            vue.createElementVNode("text", { class: "login-prompt" }, "您尚未登录"),
            vue.createElementVNode("button", {
              class: "login-btn",
              onClick: _cache[5] || (_cache[5] = () => _ctx.uni.navigateTo({ url: "/pages/login/login" }))
            }, " 立即登录 ")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : $setup.activeTab === "friends" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 3 },
        [
          vue.createCommentVNode(" 好友列表 "),
          vue.createCommentVNode(" 已登录但好友为空 "),
          $setup.filteredFriendList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "empty-container"
          }, [
            vue.createElementVNode(
              "text",
              { class: "empty-text" },
              vue.toDisplayString($setup.searchKeyword ? "未找到匹配的好友" : "暂无好友"),
              1
              /* TEXT */
            ),
            !$setup.searchKeyword ? (vue.openBlock(), vue.createElementBlock("button", {
              key: 0,
              class: "add-btn",
              onClick: $setup.navigateToAddContact
            }, " 添加好友 ")) : vue.createCommentVNode("v-if", true)
          ])) : (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              vue.createCommentVNode(" 好友列表展示 "),
              vue.createElementVNode("view", { class: "contact-list" }, [
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList($setup.filteredFriendList, (friend) => {
                    return vue.openBlock(), vue.createElementBlock("view", {
                      class: "contact-item",
                      key: friend.id
                    }, [
                      vue.createElementVNode("view", {
                        class: "left",
                        onClick: ($event) => $setup.startChatWithFriend(friend)
                      }, [
                        vue.createElementVNode("image", {
                          class: "avatar",
                          src: $setup.getAvatarUrl(friend.avatarUrl),
                          mode: "aspectFill"
                        }, null, 8, ["src"]),
                        vue.createElementVNode("view", { class: "info" }, [
                          vue.createElementVNode(
                            "text",
                            { class: "name" },
                            vue.toDisplayString(friend.nickname || friend.username),
                            1
                            /* TEXT */
                          ),
                          friend.bio ? (vue.openBlock(), vue.createElementBlock(
                            "text",
                            {
                              key: 0,
                              class: "description"
                            },
                            vue.toDisplayString(friend.bio),
                            1
                            /* TEXT */
                          )) : vue.createCommentVNode("v-if", true)
                        ])
                      ], 8, ["onClick"]),
                      vue.createElementVNode("view", { class: "actions" }, [
                        vue.createElementVNode("button", {
                          class: "more-btn",
                          onClick: ($event) => $setup.navigateToFriendDetail(friend)
                        }, [
                          vue.createElementVNode("text", { class: "fa-icon" }, "⋯")
                        ], 8, ["onClick"])
                      ])
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])
            ],
            2112
            /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
          ))
        ],
        64
        /* STABLE_FRAGMENT */
      )) : $setup.activeTab === "groups" ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 4 },
        [
          vue.createCommentVNode(" 群聊列表 "),
          vue.createCommentVNode(" 已登录但群聊为空 "),
          $setup.filteredGroupList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "empty-container"
          }, [
            vue.createElementVNode(
              "text",
              { class: "empty-text" },
              vue.toDisplayString($setup.searchKeyword ? "未找到匹配的群聊" : "暂无群聊"),
              1
              /* TEXT */
            ),
            !$setup.searchKeyword ? (vue.openBlock(), vue.createElementBlock("button", {
              key: 0,
              class: "add-btn",
              onClick: $setup.navigateToCreateGroup
            }, " 创建群聊 ")) : vue.createCommentVNode("v-if", true)
          ])) : (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              vue.createCommentVNode(" 群聊列表展示 "),
              vue.createElementVNode("view", { class: "contact-list" }, [
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList($setup.filteredGroupList, (group) => {
                    return vue.openBlock(), vue.createElementBlock("view", {
                      class: "contact-item",
                      key: group.id
                    }, [
                      vue.createElementVNode("view", {
                        class: "left",
                        onClick: ($event) => $setup.startGroupChat(group)
                      }, [
                        vue.createElementVNode("image", {
                          class: "avatar",
                          src: $setup.getAvatarUrl(group.avatarUrl),
                          mode: "aspectFill"
                        }, null, 8, ["src"]),
                        vue.createElementVNode("view", { class: "info" }, [
                          vue.createElementVNode(
                            "text",
                            { class: "name" },
                            vue.toDisplayString(group.name),
                            1
                            /* TEXT */
                          ),
                          group.description ? (vue.openBlock(), vue.createElementBlock(
                            "text",
                            {
                              key: 0,
                              class: "description"
                            },
                            vue.toDisplayString(group.description),
                            1
                            /* TEXT */
                          )) : vue.createCommentVNode("v-if", true),
                          group.memberCount ? (vue.openBlock(), vue.createElementBlock(
                            "text",
                            {
                              key: 1,
                              class: "members"
                            },
                            vue.toDisplayString(group.memberCount) + "人",
                            1
                            /* TEXT */
                          )) : vue.createCommentVNode("v-if", true)
                        ])
                      ], 8, ["onClick"]),
                      vue.createElementVNode("view", { class: "actions" }, [
                        vue.createElementVNode("button", {
                          class: "more-btn",
                          onClick: ($event) => $setup.navigateToGroupDetail(group)
                        }, [
                          vue.createElementVNode("text", { class: "fa-icon" }, "⋯")
                        ], 8, ["onClick"])
                      ])
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])
            ],
            2112
            /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
          ))
        ],
        64
        /* STABLE_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 5 },
        [
          vue.createCommentVNode(" 好友请求列表 "),
          vue.createCommentVNode(" 已登录但好友请求为空 "),
          $setup.friendRequests.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "empty-container"
          }, [
            vue.createElementVNode("text", { class: "empty-text" }, "暂无好友请求")
          ])) : (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              vue.createCommentVNode(" 好友请求列表展示 "),
              vue.createElementVNode("view", { class: "request-list" }, [
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList($setup.friendRequests, (request2) => {
                    return vue.openBlock(), vue.createElementBlock("view", {
                      class: "request-item",
                      key: request2.id
                    }, [
                      vue.createElementVNode("view", { class: "request-info" }, [
                        vue.createElementVNode("image", {
                          class: "avatar",
                          src: $setup.getAvatarUrl(request2.senderAvatarUrl),
                          mode: "aspectFill"
                        }, null, 8, ["src"]),
                        vue.createElementVNode("view", { class: "details" }, [
                          vue.createElementVNode("view", { class: "user-info" }, [
                            vue.createElementVNode(
                              "text",
                              { class: "name" },
                              vue.toDisplayString(request2.senderNickname || request2.senderUsername),
                              1
                              /* TEXT */
                            ),
                            vue.createElementVNode(
                              "text",
                              { class: "time" },
                              vue.toDisplayString($setup.formatTime(request2.createdAt)),
                              1
                              /* TEXT */
                            )
                          ]),
                          request2.message ? (vue.openBlock(), vue.createElementBlock(
                            "text",
                            {
                              key: 0,
                              class: "message"
                            },
                            vue.toDisplayString(request2.message),
                            1
                            /* TEXT */
                          )) : vue.createCommentVNode("v-if", true)
                        ])
                      ]),
                      vue.createElementVNode("view", { class: "request-actions" }, [
                        vue.createElementVNode("button", {
                          class: "accept-btn",
                          onClick: ($event) => $setup.handleRequest(request2.id, "accept")
                        }, "接受", 8, ["onClick"]),
                        vue.createElementVNode("button", {
                          class: "reject-btn",
                          onClick: ($event) => $setup.handleRequest(request2.id, "reject")
                        }, "拒绝", 8, ["onClick"])
                      ])
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])
            ],
            2112
            /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
          ))
        ],
        64
        /* STABLE_FRAGMENT */
      )),
      vue.createCommentVNode(" 添加动作菜单 "),
      vue.createVNode($setup["ActionMenu"], {
        visible: $setup.showActionMenu,
        items: $setup.actionMenuItems,
        onSelect: $setup.handleMenuSelect,
        onClose: $setup.closeActionMenu
      }, null, 8, ["visible"]),
      vue.createCommentVNode(" 自定义底部标签栏 "),
      vue.createVNode($setup["CustomTabBar"], {
        currentIndex: 1,
        class: "tab-bar-fixed"
      })
    ]);
  }
  const PagesContactsContacts = /* @__PURE__ */ _export_sfc(_sfc_main$c, [["render", _sfc_render$c], ["__scopeId", "data-v-90a1bbf6"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/contacts/contacts.vue"]]);
  const publishMoment = (content, imageUrls, visibility = "friends") => {
    return request({
      url: "/moments",
      method: "POST",
      data: { content, imageUrls, visibility }
    });
  };
  const uploadMomentImages = (files) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    return request({
      url: "/moments/upload/images",
      method: "POST",
      data: formData,
      headers: {
        "Content-Type": "multipart/form-data"
      },
      // 设置timeout更长，允许大文件上传
      timeout: 6e4,
      // 添加一个标记，指示这是上传请求
      isUpload: true
    });
  };
  const getMomentList = (lastMomentId, limit = 10, onlyMine = false, visibilityType = null) => {
    let url = "/moments";
    const params = [];
    if (lastMomentId) {
      params.push(`lastMomentId=${lastMomentId}`);
    }
    if (limit !== 10) {
      params.push(`limit=${limit}`);
    }
    if (onlyMine) {
      params.push("onlyMine=true");
    }
    if (visibilityType) {
      params.push(`visibilityType=${visibilityType}`);
    }
    if (params.length > 0) {
      url += `?${params.join("&")}`;
    }
    return request({
      url,
      method: "GET"
    });
  };
  const toggleLikeMoment = (momentId) => {
    if (!momentId) {
      formatAppLog("error", "at api/moment.js:67", "toggleLikeMoment: momentId不能为空");
      return Promise.reject(new Error("动态ID不能为空"));
    }
    formatAppLog("log", "at api/moment.js:71", "调用toggleLikeMoment API, momentId:", momentId);
    return request({
      url: `/moments/${momentId}/like`,
      method: "POST"
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:76", "toggleLikeMoment API返回结果:", result);
      return result;
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:79", "toggleLikeMoment API错误:", error);
      throw error;
    });
  };
  const commentMoment = (momentId, content) => {
    if (!momentId) {
      formatAppLog("error", "at api/moment.js:87", "commentMoment: momentId不能为空");
      return Promise.reject(new Error("动态ID不能为空"));
    }
    if (!content || !content.trim()) {
      formatAppLog("error", "at api/moment.js:92", "commentMoment: 评论内容不能为空");
      return Promise.reject(new Error("评论内容不能为空"));
    }
    formatAppLog("log", "at api/moment.js:96", "调用commentMoment API, momentId:", momentId, "content:", content);
    return request({
      url: `/moments/${momentId}/comment`,
      method: "POST",
      data: { content }
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:102", "commentMoment API返回结果:", result);
      return result;
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:105", "commentMoment API错误:", error);
      throw error;
    });
  };
  const getMomentDetail = (momentId) => {
    if (!momentId) {
      formatAppLog("error", "at api/moment.js:113", "getMomentDetail: momentId不能为空");
      return Promise.reject(new Error("动态ID不能为空"));
    }
    formatAppLog("log", "at api/moment.js:117", "调用getMomentDetail API, momentId:", momentId);
    return request({
      url: `/moments/${momentId}`,
      method: "GET"
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:122", "getMomentDetail API返回结果:", result);
      return result;
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:125", "getMomentDetail API错误:", error);
      throw error;
    });
  };
  const getMomentLikes = (momentId) => {
    if (!momentId) {
      formatAppLog("error", "at api/moment.js:133", "getMomentLikes: momentId不能为空");
      return Promise.reject(new Error("动态ID不能为空"));
    }
    formatAppLog("log", "at api/moment.js:137", "调用getMomentLikes API, momentId:", momentId);
    return request({
      url: `/moments/${momentId}/likes`,
      method: "GET"
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:142", "getMomentLikes API返回结果:", result);
      return result || [];
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:145", "getMomentLikes API错误:", error);
      throw error;
    });
  };
  const getMomentComments = (momentId) => {
    if (!momentId) {
      formatAppLog("error", "at api/moment.js:153", "getMomentComments: momentId不能为空");
      return Promise.reject(new Error("动态ID不能为空"));
    }
    formatAppLog("log", "at api/moment.js:157", "调用getMomentComments API, momentId:", momentId);
    return request({
      url: `/moments/${momentId}/comments`,
      method: "GET"
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:162", "getMomentComments API返回结果:", result);
      return result || [];
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:165", "getMomentComments API错误:", error);
      throw error;
    });
  };
  const deleteMoment = (momentId) => {
    return request({
      url: `/moments/${momentId}`,
      method: "DELETE"
    });
  };
  const deleteComment = (commentId) => {
    if (!commentId) {
      formatAppLog("error", "at api/moment.js:181", "deleteComment: commentId不能为空");
      return Promise.reject(new Error("评论ID不能为空"));
    }
    formatAppLog("log", "at api/moment.js:185", "调用deleteComment API, commentId:", commentId);
    return request({
      url: `/moments/comments/${commentId}`,
      method: "DELETE"
    }).then((result) => {
      formatAppLog("log", "at api/moment.js:190", "deleteComment API返回结果:", result);
      return result;
    }).catch((error) => {
      formatAppLog("error", "at api/moment.js:193", "deleteComment API错误:", error);
      throw error;
    });
  };
  const _sfc_main$b = {
    __name: "moments",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const isLoading = vue.ref(true);
      const isLoggedIn = vue.ref(true);
      const momentList = vue.ref([]);
      const lastMomentId = vue.ref(null);
      const hasMore = vue.ref(true);
      const tabBar = vue.ref(null);
      const activeFilterTab = vue.ref("public");
      const checkLoginStatus = () => {
        const hasToken = !!getTokenFromStorage();
        isLoggedIn.value = hasToken;
        return hasToken;
      };
      const switchFilterTab = (tab) => {
        if (activeFilterTab.value === tab)
          return;
        activeFilterTab.value = tab;
        getMoments();
      };
      const getMoments = async (loadMore2 = false) => {
        try {
          if (!loadMore2) {
            isLoading.value = true;
            lastMomentId.value = null;
            momentList.value = [];
          }
          if (!checkLoginStatus()) {
            formatAppLog("log", "at pages/moments/moments.vue:44", "用户未登录，无法获取动态列表");
            isLoading.value = false;
            return;
          }
          const lastId = loadMore2 ? lastMomentId.value : null;
          let onlyMine = false;
          let visibilityType = null;
          if (activeFilterTab.value === "mine") {
            onlyMine = true;
          } else if (activeFilterTab.value === "friends") {
            visibilityType = "friends";
          } else {
            visibilityType = "public";
          }
          formatAppLog("log", "at pages/moments/moments.vue:67", "请求参数:", { lastId, onlyMine, visibilityType });
          const response = await getMomentList(lastId, 10, onlyMine, visibilityType);
          formatAppLog("log", "at pages/moments/moments.vue:73", "获取动态列表响应:", response);
          if (!response || !Array.isArray(response)) {
            formatAppLog("error", "at pages/moments/moments.vue:75", "获取动态列表返回的数据格式不正确", response);
            uni.showToast({
              title: "获取数据格式不正确",
              icon: "none"
            });
            return;
          }
          if (loadMore2) {
            if (response.length > 0) {
              const validMoments = response.filter((item) => item && item.moment && item.moment.id);
              momentList.value = [...momentList.value, ...validMoments];
              if (validMoments.length > 0) {
                const lastMoment = validMoments[validMoments.length - 1].moment;
                lastMomentId.value = lastMoment.id;
              }
            } else {
              hasMore.value = false;
            }
          } else {
            const validMoments = response.filter((item) => item && item.moment && item.moment.id);
            momentList.value = validMoments;
            if (validMoments.length > 0) {
              const lastMoment = validMoments[validMoments.length - 1].moment;
              lastMomentId.value = lastMoment.id;
              hasMore.value = true;
            } else {
              hasMore.value = false;
            }
          }
          formatAppLog("log", "at pages/moments/moments.vue:117", "获取动态列表成功", momentList.value);
          if (momentList.value && momentList.value.length > 0) {
            formatAppLog("log", "at pages/moments/moments.vue:121", "动态示例详细结构:", JSON.stringify(momentList.value[0], null, 2));
          }
        } catch (error) {
          formatAppLog("error", "at pages/moments/moments.vue:124", "获取动态列表失败:", error);
          formatAppLog("error", "at pages/moments/moments.vue:127", "错误详情:", {
            message: error.message,
            code: error.code,
            statusCode: error.statusCode,
            data: error.data
          });
          if (error.code !== 401) {
            uni.showToast({
              title: "获取动态列表失败，请下拉刷新重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      const loadMore = () => {
        if (hasMore.value && !isLoading.value) {
          getMoments(true);
        }
      };
      const publishMoment2 = () => {
        if (!checkLoginStatus()) {
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          return;
        }
        uni.navigateTo({
          url: "/pages/moments/publish"
        });
      };
      const viewMomentDetail = (momentId) => {
        if (!momentId) {
          formatAppLog("error", "at pages/moments/moments.vue:173", "动态ID为空，无法查看详情");
          uni.showToast({
            title: "无法查看详情",
            icon: "none"
          });
          return;
        }
        formatAppLog("log", "at pages/moments/moments.vue:181", "查看动态详情，ID:", momentId);
        try {
          uni.setStorageSync("current_moment_id", momentId);
          formatAppLog("log", "at pages/moments/moments.vue:186", "已保存动态ID到本地存储");
        } catch (err) {
          formatAppLog("error", "at pages/moments/moments.vue:188", "保存动态ID失败:", err);
        }
        uni.navigateTo({
          url: `/pages/moments/detail?id=${momentId}`,
          success: () => {
            formatAppLog("log", "at pages/moments/moments.vue:195", "跳转到动态详情页成功");
          },
          fail: (err) => {
            formatAppLog("error", "at pages/moments/moments.vue:198", "跳转动态详情页失败:", err);
            uni.showToast({
              title: "跳转失败，请重试",
              icon: "none"
            });
          }
        });
      };
      const handleToggleLike = async (momentId, index) => {
        formatAppLog("log", "at pages/moments/moments.vue:209", "点赞参数 - momentId:", momentId, "index:", index);
        formatAppLog("log", "at pages/moments/moments.vue:210", "动态数据:", momentList.value[index]);
        if (!momentId) {
          formatAppLog("error", "at pages/moments/moments.vue:213", "动态ID为空，无法点赞");
          return;
        }
        const moment = momentList.value[index];
        if (moment && moment.moment) {
          formatAppLog("log", "at pages/moments/moments.vue:219", "找到动态，ID:", moment.moment.id);
          likeMoment(moment);
        } else {
          formatAppLog("error", "at pages/moments/moments.vue:222", "找不到动态或结构不正确，索引:", index);
        }
      };
      const previewImage = (current, urls) => {
        uni.previewImage({
          current,
          urls
        });
      };
      const shareMoment = (item) => {
        var _a, _b;
        if (!item || !item.moment) {
          uni.showToast({
            title: "无法分享该动态",
            icon: "none"
          });
          return;
        }
        let shareContent = item.moment.content || "";
        if (shareContent.length > 50) {
          shareContent = shareContent.substring(0, 50) + "...";
        }
        const shareTitle = `来自${((_a = item.user) == null ? void 0 : _a.nickname) || ((_b = item.user) == null ? void 0 : _b.username) || "用户"}的动态`;
        const shareImageUrl = item.imageUrls && item.imageUrls.length > 0 ? item.imageUrls[0] : "";
        const path = `/pages/moments/detail?id=${item.moment.id}`;
        uni.share({
          provider: "weixin",
          // 指定分享服务提供商
          type: 0,
          // 图文分享
          title: shareTitle,
          scene: "WXSceneSession",
          // 分享到聊天界面
          summary: shareContent,
          imageUrl: shareImageUrl,
          href: path,
          success: () => {
            formatAppLog("log", "at pages/moments/moments.vue:269", "分享成功");
          },
          fail: (err) => {
            formatAppLog("error", "at pages/moments/moments.vue:272", "分享失败", err);
            uni.showModal({
              title: "分享提示",
              content: "当前环境不支持直接分享，是否复制动态链接？",
              success: (res) => {
                if (res.confirm) {
                  const shareUrl = `${window.location.origin}/#${path}`;
                  uni.setClipboardData({
                    data: shareUrl,
                    success: () => {
                      uni.showToast({
                        title: "链接已复制",
                        icon: "success"
                      });
                    }
                  });
                }
              }
            });
          }
        });
      };
      vue.onMounted(() => {
        getMoments();
      });
      vue.onUnmounted(() => {
      });
      __expose({
        onPullDownRefresh() {
          getMoments();
        },
        onShow() {
          if (checkLoginStatus()) {
            getMoments();
          }
        },
        onReachBottom() {
          loadMore();
        }
      });
      const formatTime2 = (timeString) => {
        if (!timeString)
          return "未知时间";
        try {
          const date = new Date(timeString);
          const now2 = /* @__PURE__ */ new Date();
          const diff = now2.getTime() - date.getTime();
          if (diff < 60 * 1e3) {
            return "刚刚";
          }
          if (diff < 60 * 60 * 1e3) {
            return Math.floor(diff / (60 * 1e3)) + "分钟前";
          }
          if (diff < 24 * 60 * 60 * 1e3) {
            return Math.floor(diff / (60 * 60 * 1e3)) + "小时前";
          }
          if (diff < 30 * 24 * 60 * 60 * 1e3) {
            return Math.floor(diff / (24 * 60 * 60 * 1e3)) + "天前";
          }
          return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
        } catch (e) {
          formatAppLog("error", "at pages/moments/moments.vue:354", "时间格式化错误", e);
          return "未知时间";
        }
      };
      const likeMoment = async (moment) => {
        try {
          if (!moment || !moment.moment || !moment.moment.id) {
            formatAppLog("error", "at pages/moments/moments.vue:363", "动态数据不完整，无法进行点赞操作", moment);
            uni.showToast({
              title: "操作失败，数据不完整",
              icon: "none"
            });
            return;
          }
          const momentId = moment.moment.id;
          formatAppLog("log", "at pages/moments/moments.vue:372", "点赞动态ID:", momentId);
          const originalIsLiked = moment.isLiked;
          moment.isLiked = !moment.isLiked;
          if (moment.isLiked) {
            moment.likeCount = (moment.likeCount || 0) + 1;
          } else {
            moment.likeCount = Math.max((moment.likeCount || 1) - 1, 0);
          }
          try {
            const response = await toggleLikeMoment(momentId);
            formatAppLog("log", "at pages/moments/moments.vue:385", "点赞状态更新成功:", response);
          } catch (error) {
            formatAppLog("error", "at pages/moments/moments.vue:388", "点赞请求失败，恢复原状态:", error);
            moment.isLiked = originalIsLiked;
            if (originalIsLiked) {
              moment.likeCount = (moment.likeCount || 2) - 1;
            } else {
              moment.likeCount = (moment.likeCount || 0) + 1;
            }
            throw error;
          }
        } catch (error) {
          formatAppLog("error", "at pages/moments/moments.vue:399", "点赞操作失败", error);
          uni.showToast({
            title: "点赞失败，请重试",
            icon: "none"
          });
        }
      };
      const commentBoxVisible = vue.ref(false);
      const currentCommentMoment = vue.ref(null);
      const commentBoxInput = vue.ref("");
      const commentBoxList = vue.ref([]);
      const isLoadingCommentList = vue.ref(false);
      const isTyping = vue.ref(false);
      const showCommentBox = async (moment) => {
        if (!moment || !moment.moment || !moment.moment.id) {
          formatAppLog("error", "at pages/moments/moments.vue:418", "动态数据不完整，无法显示评论", moment);
          uni.showToast({
            title: "操作失败，数据不完整",
            icon: "none"
          });
          return;
        }
        currentCommentMoment.value = moment;
        commentBoxInput.value = "";
        commentBoxVisible.value = true;
        await fetchCommentList(moment.moment.id);
      };
      const fetchCommentList = async (momentId) => {
        if (!momentId) {
          formatAppLog("error", "at pages/moments/moments.vue:438", "动态ID为空，无法加载评论");
          return;
        }
        isLoadingCommentList.value = true;
        try {
          formatAppLog("log", "at pages/moments/moments.vue:444", "加载评论列表，动态ID:", momentId);
          const result = await getMomentComments(momentId);
          commentBoxList.value = result || [];
        } catch (error) {
          formatAppLog("error", "at pages/moments/moments.vue:448", "获取评论列表失败", error);
          uni.showToast({
            title: "获取评论失败",
            icon: "none"
          });
        } finally {
          isLoadingCommentList.value = false;
        }
      };
      const submitCommentBoxComment = async () => {
        if (!commentBoxInput.value.trim()) {
          uni.showToast({
            title: "评论内容不能为空",
            icon: "none"
          });
          return;
        }
        if (!currentCommentMoment.value || !currentCommentMoment.value.moment || !currentCommentMoment.value.moment.id) {
          formatAppLog("error", "at pages/moments/moments.vue:469", "当前动态数据不完整，无法评论", currentCommentMoment.value);
          uni.showToast({
            title: "操作失败，请重试",
            icon: "none"
          });
          return;
        }
        try {
          const momentId = currentCommentMoment.value.moment.id;
          formatAppLog("log", "at pages/moments/moments.vue:479", "提交评论，动态ID:", momentId);
          await commentMoment(momentId, commentBoxInput.value);
          commentBoxInput.value = "";
          await fetchCommentList(momentId);
          currentCommentMoment.value.commentCount = (currentCommentMoment.value.commentCount || 0) + 1;
          uni.showToast({
            title: "评论成功",
            icon: "success"
          });
        } catch (error) {
          formatAppLog("error", "at pages/moments/moments.vue:497", "评论失败", error);
          uni.showToast({
            title: "评论失败，请重试",
            icon: "none"
          });
        }
      };
      const closeCommentBox = () => {
        commentBoxVisible.value = false;
        setTimeout(() => {
          currentCommentMoment.value = null;
          commentBoxList.value = [];
        }, 300);
      };
      const listCommentContent = vue.ref("");
      const currentListMoment = vue.ref(null);
      const selectMomentToComment = (moment) => {
        currentListMoment.value = moment;
        listCommentContent.value = "";
        uni.showToast({
          title: "请在底部输入评论",
          icon: "none"
        });
        setTimeout(() => {
          uni.pageScrollTo({
            scrollTop: 9999,
            duration: 300
          });
        }, 100);
      };
      const submitListComment = async () => {
        if (!listCommentContent.value.trim()) {
          uni.showToast({
            title: "评论内容不能为空",
            icon: "none"
          });
          return;
        }
        if (!currentListMoment.value || !currentListMoment.value.moment || !currentListMoment.value.moment.id) {
          uni.showToast({
            title: "请先选择要评论的动态",
            icon: "none"
          });
          return;
        }
        try {
          const momentId = currentListMoment.value.moment.id;
          formatAppLog("log", "at pages/moments/moments.vue:555", "提交评论，动态ID:", momentId);
          await commentMoment(momentId, listCommentContent.value);
          currentListMoment.value.commentCount = (currentListMoment.value.commentCount || 0) + 1;
          listCommentContent.value = "";
          currentListMoment.value = null;
          uni.showToast({
            title: "评论成功",
            icon: "success"
          });
          getMoments();
        } catch (error) {
          formatAppLog("error", "at pages/moments/moments.vue:574", "评论失败", error);
          uni.showToast({
            title: "评论失败，请重试",
            icon: "none"
          });
        }
      };
      const handleInputFocus = () => {
        isTyping.value = true;
      };
      const handleInputBlur = () => {
        if (!commentBoxInput.value.trim()) {
          isTyping.value = false;
        }
      };
      const handleInputChange = () => {
        isTyping.value = !!commentBoxInput.value.trim();
      };
      const __returned__ = { userStore, isLoading, isLoggedIn, momentList, lastMomentId, hasMore, tabBar, activeFilterTab, checkLoginStatus, switchFilterTab, getMoments, loadMore, publishMoment: publishMoment2, viewMomentDetail, handleToggleLike, previewImage, shareMoment, formatTime: formatTime2, likeMoment, commentBoxVisible, currentCommentMoment, commentBoxInput, commentBoxList, isLoadingCommentList, isTyping, showCommentBox, fetchCommentList, submitCommentBoxComment, closeCommentBox, listCommentContent, currentListMoment, selectMomentToComment, submitListComment, handleInputFocus, handleInputBlur, handleInputChange, ref: vue.ref, onMounted: vue.onMounted, onUnmounted: vue.onUnmounted, reactive: vue.reactive, get useUserStore() {
        return useUserStore;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get getMomentList() {
        return getMomentList;
      }, get toggleLikeMoment() {
        return toggleLikeMoment;
      }, get getMomentComments() {
        return getMomentComments;
      }, get commentMoment() {
        return commentMoment;
      }, CustomTabBar };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$b(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b;
    return vue.openBlock(), vue.createElementBlock("view", { class: "moments-container tabbar-page-fix" }, [
      vue.createCommentVNode(" 标题栏 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", { class: "title" }, "动态"),
        vue.createElementVNode("view", { class: "header-right" }, [
          vue.createElementVNode("text", {
            class: "fa-icon publish-icon",
            onClick: $setup.publishMoment
          }, "")
        ])
      ]),
      vue.createCommentVNode(" 顶部标签栏 "),
      vue.createElementVNode("view", { class: "filter-tabs" }, [
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeFilterTab === "public" }]),
            onClick: _cache[0] || (_cache[0] = () => $setup.switchFilterTab("public"))
          },
          [
            vue.createElementVNode("text", { class: "tab-icon" }, [
              vue.createElementVNode("i", { class: "fas fa-globe" })
            ]),
            vue.createElementVNode("text", null, "公开动态")
          ],
          2
          /* CLASS */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeFilterTab === "friends" }]),
            onClick: _cache[1] || (_cache[1] = () => $setup.switchFilterTab("friends"))
          },
          [
            vue.createElementVNode("text", { class: "tab-icon" }, [
              vue.createElementVNode("i", { class: "fas fa-user-friends" })
            ]),
            vue.createElementVNode("text", null, "好友动态")
          ],
          2
          /* CLASS */
        ),
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["tab-item", { active: $setup.activeFilterTab === "mine" }]),
            onClick: _cache[2] || (_cache[2] = () => $setup.switchFilterTab("mine"))
          },
          [
            vue.createElementVNode("text", { class: "tab-icon" }, [
              vue.createElementVNode("i", { class: "fas fa-user" })
            ]),
            vue.createElementVNode("text", null, "我的动态")
          ],
          2
          /* CLASS */
        )
      ]),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading && $setup.momentList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", { class: "loading-icon" }, [
          vue.createElementVNode("i", { class: "fas fa-spinner fa-spin" })
        ]),
        vue.createElementVNode("text", null, "加载中...")
      ])) : !$setup.isLoggedIn ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 未登录状态 "),
          vue.createElementVNode("view", { class: "not-logged-in" }, [
            vue.createElementVNode("text", { class: "login-prompt" }, "您尚未登录"),
            vue.createElementVNode("button", {
              class: "login-btn",
              onClick: _cache[3] || (_cache[3] = () => _ctx.uni.navigateTo({ url: "/pages/login/login" }))
            }, [
              vue.createElementVNode("i", { class: "fas fa-sign-in-alt" }),
              vue.createTextVNode(" 立即登录 ")
            ])
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : $setup.momentList.length === 0 ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 已登录但动态为空 "),
          vue.createElementVNode("view", { class: "empty-container" }, [
            vue.createElementVNode("text", { class: "empty-text" }, [
              $setup.activeFilterTab === "public" ? (vue.openBlock(), vue.createElementBlock("span", { key: 0 }, "暂无公开动态")) : $setup.activeFilterTab === "friends" ? (vue.openBlock(), vue.createElementBlock("span", { key: 1 }, "暂无好友动态")) : (vue.openBlock(), vue.createElementBlock("span", { key: 2 }, "你还没有发布动态"))
            ]),
            vue.createElementVNode("button", {
              class: "publish-btn",
              onClick: $setup.publishMoment
            }, [
              vue.createElementVNode("i", { class: "fas fa-pen" }),
              vue.createTextVNode(" 发布动态 ")
            ])
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 动态列表 "),
      $setup.momentList.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 3,
        class: "moments-list"
      }, [
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($setup.momentList, (item, index) => {
            var _a2, _b2, _c;
            return vue.openBlock(), vue.createElementBlock("view", {
              class: "moment-item",
              key: item.moment.id,
              onClick: ($event) => $setup.viewMomentDetail(item.moment.id)
            }, [
              vue.createCommentVNode(" 用户信息 "),
              vue.createElementVNode("view", { class: "user-info" }, [
                vue.createElementVNode("image", {
                  class: "avatar",
                  src: ((_a2 = item.user) == null ? void 0 : _a2.avatarUrl) || "/static/default-avatar.png",
                  mode: "aspectFill"
                }, null, 8, ["src"]),
                vue.createElementVNode("view", { class: "user-meta" }, [
                  vue.createElementVNode(
                    "view",
                    { class: "user-name" },
                    vue.toDisplayString(((_b2 = item.user) == null ? void 0 : _b2.nickname) || ((_c = item.user) == null ? void 0 : _c.username) || "用户"),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "moment-time" }, [
                    vue.createElementVNode("i", { class: "far fa-clock" }),
                    vue.createTextVNode(
                      " " + vue.toDisplayString($setup.formatTime(item.moment.createdAt)),
                      1
                      /* TEXT */
                    )
                  ])
                ]),
                vue.createCommentVNode(" 可见性标识 "),
                vue.createElementVNode("view", { class: "visibility-badge" }, [
                  item.moment.visibility === "public" ? (vue.openBlock(), vue.createElementBlock("i", {
                    key: 0,
                    class: "fas fa-globe",
                    title: "公开"
                  })) : item.moment.visibility === "friends" ? (vue.openBlock(), vue.createElementBlock("i", {
                    key: 1,
                    class: "fas fa-user-friends",
                    title: "好友可见"
                  })) : (vue.openBlock(), vue.createElementBlock("i", {
                    key: 2,
                    class: "fas fa-lock",
                    title: "仅自己可见"
                  }))
                ])
              ]),
              vue.createCommentVNode(" 动态内容 "),
              vue.createElementVNode(
                "view",
                { class: "moment-content" },
                vue.toDisplayString(item.moment.content),
                1
                /* TEXT */
              ),
              vue.createCommentVNode(" 图片区域 "),
              item.imageUrls && item.imageUrls.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "image-grid"
              }, [
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList(item.imageUrls, (img, imgIndex) => {
                    return vue.openBlock(), vue.createElementBlock("image", {
                      key: imgIndex,
                      src: img,
                      mode: "aspectFill",
                      class: vue.normalizeClass(["moment-image", `grid-${Math.min(3, item.imageUrls.length)}`]),
                      onClick: vue.withModifiers(() => $setup.previewImage(img, item.imageUrls), ["stop"])
                    }, null, 10, ["src", "onClick"]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])) : vue.createCommentVNode("v-if", true),
              vue.createCommentVNode(" 操作栏 "),
              vue.createElementVNode("view", { class: "action-bar" }, [
                vue.createCommentVNode(" 点赞按钮 "),
                vue.createElementVNode("view", {
                  class: "action-btn",
                  onClick: vue.withModifiers(($event) => $setup.handleToggleLike(item.moment.id, index), ["stop"])
                }, [
                  vue.createElementVNode("text", { class: "action-icon" }, [
                    vue.createElementVNode(
                      "i",
                      {
                        class: vue.normalizeClass(item.isLiked ? "fas fa-thumbs-up liked" : "far fa-thumbs-up")
                      },
                      null,
                      2
                      /* CLASS */
                    )
                  ]),
                  vue.createElementVNode(
                    "text",
                    { class: "action-text" },
                    vue.toDisplayString(item.likeCount || 0),
                    1
                    /* TEXT */
                  )
                ], 8, ["onClick"]),
                vue.createCommentVNode(" 评论按钮 "),
                vue.createElementVNode("view", {
                  class: "action-btn",
                  onClick: vue.withModifiers(($event) => $setup.showCommentBox(item), ["stop"])
                }, [
                  vue.createElementVNode("text", { class: "action-icon" }, [
                    vue.createElementVNode("i", { class: "far fa-comment-dots" })
                  ]),
                  vue.createElementVNode(
                    "text",
                    { class: "action-text" },
                    vue.toDisplayString(item.commentCount || 0),
                    1
                    /* TEXT */
                  )
                ], 8, ["onClick"]),
                vue.createCommentVNode(" 查看详情按钮 "),
                vue.createElementVNode("view", {
                  class: "action-btn",
                  onClick: vue.withModifiers(($event) => $setup.viewMomentDetail(item.moment.id), ["stop"])
                }, [
                  vue.createElementVNode("text", { class: "action-icon" }, [
                    vue.createElementVNode("i", { class: "far fa-eye" })
                  ]),
                  vue.createElementVNode("text", { class: "action-text" }, "详情")
                ], 8, ["onClick"])
              ])
            ], 8, ["onClick"]);
          }),
          128
          /* KEYED_FRAGMENT */
        ))
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 加载更多 "),
      $setup.hasMore ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 4,
        class: "load-more"
      }, [
        $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("text", { key: 0 }, [
          vue.createElementVNode("i", { class: "fas fa-spinner fa-spin" }),
          vue.createTextVNode(" 加载中...")
        ])) : (vue.openBlock(), vue.createElementBlock("text", {
          key: 1,
          onClick: $setup.loadMore
        }, [
          vue.createElementVNode("i", { class: "fas fa-arrow-down" }),
          vue.createTextVNode(" 点击加载更多")
        ]))
      ])) : (vue.openBlock(), vue.createElementBlock("view", {
        key: 5,
        class: "load-more"
      }, [
        vue.createElementVNode("text", null, [
          vue.createElementVNode("i", { class: "fas fa-check" }),
          vue.createTextVNode(" 没有更多动态了")
        ])
      ])),
      vue.createCommentVNode(" 发布按钮 "),
      vue.createElementVNode("view", {
        class: "publish-moment-btn",
        onClick: $setup.publishMoment
      }, [
        vue.createElementVNode("i", { class: "fas fa-pen" })
      ]),
      vue.createCommentVNode(" 评论框 "),
      $setup.commentBoxVisible ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 6,
        class: "comment-box-mask",
        onClick: vue.withModifiers($setup.closeCommentBox, ["stop"])
      })) : vue.createCommentVNode("v-if", true),
      $setup.commentBoxVisible ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 7,
        class: "comment-box"
      }, [
        vue.createCommentVNode(" 顶部区域 "),
        vue.createElementVNode("view", { class: "comment-box-header" }, [
          vue.createElementVNode("text", { class: "comment-box-title" }, "评论"),
          $setup.isTyping ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "comment-box-status"
          }, [
            vue.createElementVNode("text", null, "正在输入中")
          ])) : vue.createCommentVNode("v-if", true),
          vue.createElementVNode("view", {
            class: "comment-box-close",
            onClick: $setup.closeCommentBox
          }, [
            vue.createElementVNode("i", { class: "fas fa-times" })
          ])
        ]),
        vue.createCommentVNode(" 底部输入区域 - 移到中间区域之前 "),
        vue.createElementVNode("view", { class: "comment-box-footer" }, [
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              class: "comment-box-input",
              "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => $setup.commentBoxInput = $event),
              placeholder: "写下你的评论...",
              "confirm-type": "send",
              onConfirm: $setup.submitCommentBoxComment,
              onFocus: $setup.handleInputFocus,
              onBlur: $setup.handleInputBlur,
              onInput: $setup.handleInputChange
            },
            null,
            544
            /* NEED_HYDRATION, NEED_PATCH */
          ), [
            [vue.vModelText, $setup.commentBoxInput]
          ]),
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["comment-box-submit", { disabled: !$setup.commentBoxInput.trim() }]),
              onClick: $setup.submitCommentBoxComment
            },
            [
              vue.createElementVNode("i", { class: "fas fa-paper-plane" })
            ],
            2
            /* CLASS */
          )
        ]),
        vue.createCommentVNode(" 中部评论列表 "),
        vue.createElementVNode("scroll-view", {
          class: "comment-box-content",
          "scroll-y": ""
        }, [
          $setup.isLoadingCommentList ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "comment-box-loading"
          }, [
            vue.createElementVNode("text", { class: "loading-icon" }, [
              vue.createElementVNode("i", { class: "fas fa-spinner fa-spin" })
            ]),
            vue.createElementVNode("text", null, "加载中...")
          ])) : $setup.commentBoxList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 1,
            class: "comment-box-empty"
          }, [
            vue.createElementVNode("text", null, "暂无评论，快来发表第一条评论吧")
          ])) : (vue.openBlock(), vue.createElementBlock("view", {
            key: 2,
            class: "comment-box-list"
          }, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.commentBoxList, (comment, idx) => {
                var _a2, _b2, _c, _d, _e, _f;
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "comment-box-item",
                  key: ((_a2 = comment.comment) == null ? void 0 : _a2.id) || idx
                }, [
                  vue.createElementVNode("image", {
                    class: "comment-user-avatar",
                    src: ((_b2 = comment.user) == null ? void 0 : _b2.avatarUrl) || "/static/default-avatar.png",
                    mode: "aspectFill"
                  }, null, 8, ["src"]),
                  vue.createElementVNode("view", { class: "comment-box-item-content" }, [
                    vue.createElementVNode("view", { class: "comment-box-item-header" }, [
                      vue.createElementVNode(
                        "text",
                        { class: "comment-user-name" },
                        vue.toDisplayString(((_c = comment.user) == null ? void 0 : _c.nickname) || ((_d = comment.user) == null ? void 0 : _d.username) || "用户"),
                        1
                        /* TEXT */
                      ),
                      vue.createElementVNode(
                        "text",
                        { class: "comment-time" },
                        vue.toDisplayString($setup.formatTime((_e = comment.comment) == null ? void 0 : _e.createdAt)),
                        1
                        /* TEXT */
                      )
                    ]),
                    vue.createElementVNode(
                      "text",
                      { class: "comment-text" },
                      vue.toDisplayString((_f = comment.comment) == null ? void 0 : _f.content),
                      1
                      /* TEXT */
                    )
                  ])
                ]);
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ]))
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 添加底部评论输入框 "),
      $setup.currentListMoment ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 8,
        class: "list-comment-container"
      }, [
        vue.createElementVNode("view", { class: "comment-target-info" }, [
          vue.createElementVNode(
            "text",
            null,
            "正在回复: " + vue.toDisplayString(((_a = $setup.currentListMoment.user) == null ? void 0 : _a.nickname) || ((_b = $setup.currentListMoment.user) == null ? void 0 : _b.username) || "用户") + "的动态",
            1
            /* TEXT */
          ),
          vue.createElementVNode("view", {
            class: "close-btn",
            onClick: _cache[5] || (_cache[5] = ($event) => $setup.currentListMoment = null)
          }, [
            vue.createElementVNode("i", { class: "fas fa-times" })
          ])
        ]),
        vue.createElementVNode("view", { class: "list-comment-input-wrapper" }, [
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              class: "list-comment-input",
              "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => $setup.listCommentContent = $event),
              placeholder: "写下你的评论...",
              focus: "",
              "confirm-type": "send",
              onConfirm: $setup.submitListComment
            },
            null,
            544
            /* NEED_HYDRATION, NEED_PATCH */
          ), [
            [vue.vModelText, $setup.listCommentContent]
          ]),
          vue.createElementVNode("view", {
            class: "list-comment-submit",
            onClick: $setup.submitListComment
          }, [
            vue.createElementVNode("i", { class: "fas fa-paper-plane" })
          ])
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 底部安全区域 "),
      vue.createElementVNode("view", { class: "safe-area-bottom" }),
      vue.createCommentVNode(" 自定义底部标签栏 "),
      vue.createVNode($setup["CustomTabBar"], {
        currentIndex: 2,
        class: "tab-bar-fixed"
      })
    ]);
  }
  const PagesMomentsMoments = /* @__PURE__ */ _export_sfc(_sfc_main$b, [["render", _sfc_render$b], ["__scopeId", "data-v-15195e77"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/moments/moments.vue"]]);
  const _sfc_main$a = {
    __name: "publish",
    setup(__props, { expose: __expose }) {
      __expose();
      const content = vue.ref("");
      const imageUrls = vue.ref([]);
      const isSubmitting = vue.ref(false);
      const privacyLevel = vue.ref("public");
      const privacyOptions = vue.reactive([
        { value: "public", label: "公开" },
        { value: "friends", label: "仅好友可见" },
        { value: "private", label: "仅自己可见" }
      ]);
      const uploadProgress = vue.ref(0);
      const isUploading = vue.ref(false);
      const errorMessage = vue.ref("");
      const showError = vue.ref(false);
      const isDraft = vue.ref(false);
      const goBack = () => {
        uni.navigateBack();
      };
      const chooseImage = () => {
        if (imageUrls.value.length >= 9) {
          uni.showToast({
            title: "最多只能上传9张图片",
            icon: "none"
          });
          return;
        }
        uni.chooseImage({
          count: 9 - imageUrls.value.length,
          sizeType: ["compressed"],
          sourceType: ["album", "camera"],
          success: (res) => {
            const tempFilePaths = res.tempFilePaths;
            for (let i = 0; i < tempFilePaths.length; i++) {
              imageUrls.value.push(tempFilePaths[i]);
            }
          },
          fail: (err) => {
            formatAppLog("error", "at pages/moments/publish.vue:61", "选择图片失败", err);
          }
        });
      };
      const removeImage = (index) => {
        imageUrls.value.splice(index, 1);
      };
      const previewImage = (current) => {
        uni.previewImage({
          urls: imageUrls.value,
          current
        });
      };
      const showErrorMessage = (message) => {
        errorMessage.value = message;
        showError.value = true;
        setTimeout(() => {
          showError.value = false;
        }, 3e3);
      };
      const saveDraft = () => {
        try {
          const draft = {
            content: content.value,
            imagePaths: imageUrls.value,
            privacyLevel: privacyLevel.value,
            timestamp: (/* @__PURE__ */ new Date()).getTime()
          };
          uni.setStorage({
            key: "moment_draft",
            data: JSON.stringify(draft),
            success: () => {
              isDraft.value = true;
              uni.showToast({
                title: "草稿已保存",
                icon: "success"
              });
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/moments/publish.vue:111", "保存草稿失败", error);
          showErrorMessage("保存草稿失败");
        }
      };
      const loadDraft = () => {
        uni.getStorage({
          key: "moment_draft",
          success: (res) => {
            try {
              const draft = JSON.parse(res.data);
              const now2 = (/* @__PURE__ */ new Date()).getTime();
              const draftTime = draft.timestamp || 0;
              const expireTime = 24 * 60 * 60 * 1e3;
              if (now2 - draftTime > expireTime) {
                uni.removeStorage({ key: "moment_draft" });
                return;
              }
              uni.showModal({
                title: "发现未发布的草稿",
                content: "是否恢复上次编辑的内容？",
                success: (res2) => {
                  if (res2.confirm) {
                    content.value = draft.content || "";
                    imageUrls.value = draft.imagePaths || [];
                    privacyLevel.value = draft.privacyLevel || "public";
                    isDraft.value = true;
                  } else {
                    uni.removeStorage({ key: "moment_draft" });
                  }
                }
              });
            } catch (error) {
              formatAppLog("error", "at pages/moments/publish.vue:153", "解析草稿失败", error);
              uni.removeStorage({ key: "moment_draft" });
            }
          }
        });
      };
      const deleteDraft = () => {
        uni.removeStorage({
          key: "moment_draft",
          success: () => {
            isDraft.value = false;
          }
        });
      };
      const uploadImages = async () => {
        if (imageUrls.value.length === 0) {
          return [];
        }
        try {
          isUploading.value = true;
          uploadProgress.value = 0;
          const uploadPromises = imageUrls.value.map((filePath, index) => {
            return new Promise((resolve, reject) => {
              const token = getTokenFromStorage();
              const authHeader = token.startsWith("Bearer ") ? token.substring(7) : token;
              const uploadTask = uni.uploadFile({
                url: baseUrl + "/moments/upload/images",
                // 使用baseUrl变量
                filePath,
                name: "files",
                header: {
                  // 使用纯token，不加Bearer前缀
                  Authorization: authHeader
                },
                success: (res) => {
                  formatAppLog("log", "at pages/moments/publish.vue:196", "上传响应:", res);
                  if (res.statusCode === 200) {
                    try {
                      const data = JSON.parse(res.data);
                      if (data.code === 200) {
                        resolve(data.data);
                      } else {
                        reject(new Error(data.message || "上传失败"));
                      }
                    } catch (error) {
                      reject(new Error("解析响应失败"));
                    }
                  } else {
                    reject(new Error(`上传失败，状态码: ${res.statusCode}`));
                  }
                },
                fail: (err) => {
                  formatAppLog("error", "at pages/moments/publish.vue:213", "上传失败:", err);
                  reject(err);
                }
              });
              uploadTask.onProgressUpdate((res) => {
                const totalProgress = index / imageUrls.value.length * 100 + res.progress / imageUrls.value.length;
                uploadProgress.value = totalProgress;
              });
            });
          });
          const results = await Promise.all(uploadPromises);
          return results.flat();
        } catch (error) {
          formatAppLog("error", "at pages/moments/publish.vue:232", "上传图片失败", error);
          showErrorMessage("上传图片失败: " + (error.message || "未知错误"));
          throw error;
        } finally {
          isUploading.value = false;
        }
      };
      const handleSubmit = async () => {
        if (!content.value.trim() && imageUrls.value.length === 0) {
          showErrorMessage("请输入内容或上传图片");
          return;
        }
        if (isSubmitting.value) {
          return;
        }
        isSubmitting.value = true;
        try {
          uni.showLoading({
            title: "发布中..."
          });
          let finalImageUrls = [];
          if (imageUrls.value.length > 0) {
            finalImageUrls = await uploadImages();
          }
          await publishMoment(content.value, finalImageUrls, privacyLevel.value);
          uni.hideLoading();
          uni.showToast({
            title: "发布成功",
            icon: "success",
            duration: 2e3
          });
          deleteDraft();
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/moments/publish.vue:286", "发布动态失败", error);
          uni.hideLoading();
          showErrorMessage("发布失败: " + (error.message || "请重试"));
        } finally {
          isSubmitting.value = false;
        }
      };
      const cancelEdit = () => {
        if ((content.value.trim() || imageUrls.value.length > 0) && !isDraft.value) {
          uni.showModal({
            title: "保存草稿",
            content: "是否将当前编辑内容保存为草稿？",
            confirmText: "保存",
            cancelText: "不保存",
            success: (res) => {
              if (res.confirm) {
                saveDraft();
                setTimeout(() => {
                  uni.navigateBack();
                }, 500);
              } else {
                uni.navigateBack();
              }
            }
          });
        } else {
          uni.navigateBack();
        }
      };
      vue.onMounted(() => {
        loadDraft();
      });
      const __returned__ = { content, imageUrls, isSubmitting, privacyLevel, privacyOptions, uploadProgress, isUploading, errorMessage, showError, isDraft, goBack, chooseImage, removeImage, previewImage, showErrorMessage, saveDraft, loadDraft, deleteDraft, uploadImages, handleSubmit, cancelEdit, ref: vue.ref, reactive: vue.reactive, onMounted: vue.onMounted, get publishMoment() {
        return publishMoment;
      }, get uploadMomentImages() {
        return uploadMomentImages;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get baseUrl() {
        return baseUrl;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$a(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "publish-container publish-page-header" }, [
      vue.createCommentVNode(" 顶部导航 "),
      vue.createElementVNode("view", { class: "navbar" }, [
        vue.createElementVNode("view", {
          class: "nav-left",
          onClick: $setup.cancelEdit
        }, [
          vue.createElementVNode("text", null, "取消")
        ]),
        vue.createElementVNode("view", { class: "nav-title" }, [
          vue.createElementVNode("text", null, "发布动态")
        ]),
        vue.createElementVNode("view", {
          class: "nav-right",
          onClick: $setup.handleSubmit
        }, [
          vue.createElementVNode("text", null, "发布")
        ])
      ]),
      vue.createCommentVNode(" 内容区域 "),
      vue.createElementVNode("view", { class: "content-area" }, [
        vue.createCommentVNode(" 文本输入 "),
        vue.withDirectives(vue.createElementVNode(
          "textarea",
          {
            class: "content-input",
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.content = $event),
            placeholder: "分享你的生活...",
            maxlength: "500",
            "auto-height": ""
          },
          null,
          512
          /* NEED_PATCH */
        ), [
          [vue.vModelText, $setup.content]
        ]),
        vue.createCommentVNode(" 图片预览区域 "),
        $setup.imageUrls.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "image-grid"
        }, [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.imageUrls, (image, index) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "image-item",
                key: index
              }, [
                vue.createElementVNode("image", {
                  src: image,
                  mode: "aspectFill",
                  class: "preview-image",
                  onClick: () => $setup.previewImage(image)
                }, null, 8, ["src", "onClick"]),
                vue.createElementVNode("view", {
                  class: "remove-icon",
                  onClick: () => $setup.removeImage(index)
                }, "×", 8, ["onClick"])
              ]);
            }),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 图片上传按钮 "),
        $setup.imageUrls.length < 9 ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 1,
          class: "upload-button",
          onClick: $setup.chooseImage
        }, [
          vue.createElementVNode("text", { class: "upload-icon" }, "+"),
          vue.createElementVNode("text", { class: "upload-text" }, "添加图片")
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 上传进度条 "),
        $setup.isUploading ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 2,
          class: "progress-container"
        }, [
          vue.createElementVNode(
            "view",
            { class: "progress-text" },
            "上传进度: " + vue.toDisplayString(Math.floor($setup.uploadProgress)) + "%",
            1
            /* TEXT */
          ),
          vue.createElementVNode("view", { class: "progress-bar" }, [
            vue.createElementVNode(
              "view",
              {
                class: "progress-fill",
                style: vue.normalizeStyle({ width: $setup.uploadProgress + "%" })
              },
              null,
              4
              /* STYLE */
            )
          ])
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 隐私设置 "),
        vue.createElementVNode("view", { class: "privacy-setting" }, [
          vue.createElementVNode("text", { class: "setting-label" }, "可见范围"),
          vue.createElementVNode("picker", {
            value: $setup.privacyLevel,
            range: $setup.privacyOptions,
            "range-key": "label",
            onChange: _cache[1] || (_cache[1] = (e) => $setup.privacyLevel = $setup.privacyOptions[e.detail.value].value)
          }, [
            vue.createElementVNode("view", { class: "picker-value" }, [
              vue.createTextVNode(
                vue.toDisplayString($setup.privacyOptions.find((option) => option.value === $setup.privacyLevel).label) + " ",
                1
                /* TEXT */
              ),
              vue.createElementVNode("text", { class: "picker-arrow" }, "▼")
            ])
          ], 40, ["value", "range"])
        ]),
        vue.createCommentVNode(" 草稿状态 "),
        $setup.isDraft ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 3,
          class: "draft-status"
        }, [
          vue.createElementVNode("text", null, "草稿已保存")
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 底部操作栏 "),
        vue.createElementVNode("view", { class: "bottom-actions" }, [
          vue.createElementVNode("view", {
            class: "action-button",
            onClick: $setup.saveDraft
          }, [
            vue.createElementVNode("text", null, "保存草稿")
          ])
        ])
      ]),
      vue.createCommentVNode(" 错误提示 "),
      $setup.showError ? (vue.openBlock(), vue.createElementBlock(
        "view",
        {
          key: 0,
          class: "error-message"
        },
        vue.toDisplayString($setup.errorMessage),
        1
        /* TEXT */
      )) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesMomentsPublish = /* @__PURE__ */ _export_sfc(_sfc_main$a, [["render", _sfc_render$a], ["__scopeId", "data-v-832c89b7"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/moments/publish.vue"]]);
  const _sfc_main$9 = {
    __name: "detail",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const momentId = vue.ref("");
      const momentDetail = vue.ref(null);
      const activeTab = vue.ref("comment");
      const likeList = vue.ref([]);
      const commentList = vue.ref([]);
      const commentContent = vue.ref("");
      const hasLiked = vue.ref(false);
      const isLoading = vue.ref(true);
      const isSubmittingComment = vue.ref(false);
      const isOwnMoment = vue.ref(false);
      const isLoadFailed = vue.ref(false);
      const errorMessage = vue.ref("");
      const getFullImageUrl2 = (url) => {
        if (!url)
          return "/static/default-avatar.png";
        if (url.startsWith("http"))
          return url;
        return url;
      };
      const handleBack = () => {
        uni.navigateBack();
      };
      const showActionMenu = () => {
        uni.showActionSheet({
          itemList: ["删除"],
          success: (res) => {
            if (res.tapIndex === 0) {
              handleDeleteMoment();
            }
          }
        });
      };
      const getCssGridClass = (count) => {
        if (count <= 1)
          return "1";
        if (count <= 4)
          return "2";
        return "3";
      };
      const canDeleteComment = (comment) => {
        if (!comment || !comment.comment || !comment.user || !userStore.userInfo) {
          return false;
        }
        if (isOwnMoment.value) {
          return true;
        }
        return comment.user.id === userStore.userInfo.id;
      };
      const promptDeleteComment = (commentId) => {
        if (!commentId)
          return;
        handleDeleteComment(commentId);
      };
      const navigateToUserProfile = (userId) => {
        if (!userId) {
          formatAppLog("warn", "at pages/moments/detail.vue:98", "无法导航到用户资料页：用户ID为空");
          return;
        }
        formatAppLog("log", "at pages/moments/detail.vue:102", "导航到用户资料页", userId);
        const currentUserId = userStore.userInfo ? userStore.userInfo.id : null;
        const isSelf = currentUserId && userId === currentUserId;
        if (isSelf) {
          uni.navigateTo({
            url: "/pages/mine/profile/profile",
            fail: (err) => {
              formatAppLog("error", "at pages/moments/detail.vue:113", "导航到个人资料页失败", err);
              uni.showToast({
                title: "导航失败",
                icon: "none"
              });
            }
          });
        } else {
          uni.navigateTo({
            url: `/pages/contacts/profile?userId=${userId}`,
            fail: (err) => {
              formatAppLog("error", "at pages/moments/detail.vue:125", "导航到用户资料页失败", err);
              uni.showToast({
                title: "导航失败",
                icon: "none"
              });
            }
          });
        }
      };
      const switchTab = (tab) => {
        activeTab.value = tab;
      };
      const formatTime2 = (timeString) => {
        if (!timeString)
          return "未知时间";
        try {
          const date = new Date(timeString);
          const now2 = /* @__PURE__ */ new Date();
          const diff = now2.getTime() - date.getTime();
          if (diff < 60 * 1e3) {
            return "刚刚";
          }
          if (diff < 60 * 60 * 1e3) {
            return Math.floor(diff / (60 * 1e3)) + "分钟前";
          }
          if (diff < 24 * 60 * 60 * 1e3) {
            return Math.floor(diff / (60 * 60 * 1e3)) + "小时前";
          }
          if (diff < 30 * 24 * 60 * 60 * 1e3) {
            return Math.floor(diff / (24 * 60 * 60 * 1e3)) + "天前";
          }
          return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
        } catch (e) {
          formatAppLog("error", "at pages/moments/detail.vue:172", "时间格式化错误", e);
          return "未知时间";
        }
      };
      const fetchMomentDetail = async () => {
        if (!momentId.value) {
          throw new Error("动态ID为空，无法获取详情");
        }
        try {
          formatAppLog("log", "at pages/moments/detail.vue:184", "获取动态详情, ID:", momentId.value);
          const result = await getMomentDetail(momentId.value);
          formatAppLog("log", "at pages/moments/detail.vue:187", "动态详情结果:", result);
          if (!result) {
            throw new Error("获取动态详情失败，返回数据为空");
          }
          if (!result.moment) {
            result.moment = {};
            formatAppLog("warn", "at pages/moments/detail.vue:197", "动态详情中缺少 moment 对象");
          }
          if (!result.user) {
            result.user = {};
            formatAppLog("warn", "at pages/moments/detail.vue:203", "动态详情中缺少 user 对象");
          }
          if (!result.imageUrls) {
            result.imageUrls = [];
            formatAppLog("warn", "at pages/moments/detail.vue:209", "动态详情中缺少 imageUrls 数组");
          }
          momentDetail.value = result;
          hasLiked.value = result.isLiked || false;
          const currentUserId = userStore.userInfo ? userStore.userInfo.id : null;
          const momentUserId = result.user ? result.user.id : null;
          isOwnMoment.value = result.isOwner || currentUserId && momentUserId && currentUserId == momentUserId;
          formatAppLog("log", "at pages/moments/detail.vue:221", "是否是自己的动态:", isOwnMoment.value);
          isLoadFailed.value = false;
          errorMessage.value = "";
          return result;
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:229", "获取动态详情失败", error);
          isLoadFailed.value = true;
          errorMessage.value = (error == null ? void 0 : error.message) || "获取动态详情失败";
          uni.showToast({
            title: "获取动态详情失败",
            icon: "none"
          });
          throw error;
        }
      };
      const fetchLikeList = async () => {
        if (!momentId.value) {
          formatAppLog("warn", "at pages/moments/detail.vue:244", "动态ID为空，无法获取点赞列表");
          return [];
        }
        try {
          formatAppLog("log", "at pages/moments/detail.vue:249", "获取点赞列表，动态ID:", momentId.value);
          const result = await getMomentLikes(momentId.value);
          formatAppLog("log", "at pages/moments/detail.vue:251", "获取到点赞列表:", result);
          likeList.value = Array.isArray(result) ? result : [];
          return likeList.value;
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:257", "获取点赞列表失败", error);
          likeList.value = [];
          return [];
        }
      };
      const fetchCommentList = async () => {
        if (!momentId.value) {
          formatAppLog("warn", "at pages/moments/detail.vue:266", "动态ID为空，无法获取评论列表");
          return [];
        }
        try {
          formatAppLog("log", "at pages/moments/detail.vue:271", "获取评论列表，动态ID:", momentId.value);
          const result = await getMomentComments(momentId.value);
          formatAppLog("log", "at pages/moments/detail.vue:273", "获取到评论列表:", result);
          if (!Array.isArray(result)) {
            formatAppLog("warn", "at pages/moments/detail.vue:277", "返回的评论列表不是数组格式:", result);
            commentList.value = [];
            return [];
          }
          commentList.value = result.map((item) => {
            const commentItem = { ...item };
            if (!commentItem.comment) {
              commentItem.comment = {};
              formatAppLog("warn", "at pages/moments/detail.vue:289", "评论对象缺少comment子对象");
            }
            if (!commentItem.user) {
              commentItem.user = {};
              formatAppLog("warn", "at pages/moments/detail.vue:294", "评论对象缺少user子对象");
            }
            return commentItem;
          });
          return commentList.value;
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:302", "获取评论列表失败", error);
          commentList.value = [];
          return [];
        }
      };
      const handleToggleLike = async () => {
        if (!momentId.value) {
          formatAppLog("error", "at pages/moments/detail.vue:312", "点赞失败：动态ID为空");
          uni.showToast({
            title: "操作失败，请重试",
            icon: "none"
          });
          return;
        }
        const originalState = hasLiked.value;
        hasLiked.value = !hasLiked.value;
        if (momentDetail.value) {
          if (hasLiked.value) {
            momentDetail.value.likeCount = (momentDetail.value.likeCount || 0) + 1;
          } else {
            momentDetail.value.likeCount = Math.max(0, (momentDetail.value.likeCount || 0) - 1);
          }
        }
        try {
          formatAppLog("log", "at pages/moments/detail.vue:334", "点赞/取消点赞动态:", momentId.value);
          await toggleLikeMoment(momentId.value);
          formatAppLog("log", "at pages/moments/detail.vue:337", "点赞状态更新为:", hasLiked.value);
          uni.showToast({
            title: hasLiked.value ? "已点赞" : "已取消点赞",
            icon: "none"
          });
          await fetchLikeList();
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:348", "点赞操作失败", error);
          hasLiked.value = originalState;
          if (momentDetail.value) {
            if (originalState) {
              momentDetail.value.likeCount = (momentDetail.value.likeCount || 0) + 1;
            } else {
              momentDetail.value.likeCount = Math.max(0, (momentDetail.value.likeCount || 0) - 1);
            }
          }
          let errorMsg = "操作失败，请重试";
          if (error && error.message) {
            if (error.message.includes("权限")) {
              errorMsg = "您没有权限操作该动态";
            } else if (error.message.includes("不存在")) {
              errorMsg = "该动态已不存在";
            }
          }
          uni.showToast({
            title: errorMsg,
            icon: "none"
          });
        }
      };
      const handleSubmitComment = async () => {
        if (!commentContent.value || !commentContent.value.trim()) {
          uni.showToast({
            title: "评论内容不能为空",
            icon: "none"
          });
          return;
        }
        if (!momentId.value) {
          formatAppLog("error", "at pages/moments/detail.vue:391", "提交评论失败：动态ID为空");
          uni.showToast({
            title: "操作失败，请重试",
            icon: "none"
          });
          return;
        }
        if (isSubmittingComment.value) {
          return;
        }
        isSubmittingComment.value = true;
        const commentText = commentContent.value.trim();
        try {
          formatAppLog("log", "at pages/moments/detail.vue:408", "提交评论，内容:", commentText);
          await commentMoment(momentId.value, commentText);
          commentContent.value = "";
          await fetchCommentList();
          if (momentDetail.value) {
            momentDetail.value.commentCount = (momentDetail.value.commentCount || 0) + 1;
          }
          switchTab("comment");
          uni.showToast({
            title: "评论成功",
            icon: "success"
          });
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:431", "提交评论失败", error);
          let errorMsg = "评论失败，请重试";
          if (error && error.message) {
            if (error.message.includes("权限")) {
              errorMsg = "您没有权限评论该动态";
            } else if (error.message.includes("不存在")) {
              errorMsg = "该动态已不存在";
            }
          }
          uni.showToast({
            title: errorMsg,
            icon: "none"
          });
        } finally {
          isSubmittingComment.value = false;
        }
      };
      const handleDeleteComment = async (commentId) => {
        if (!commentId) {
          formatAppLog("error", "at pages/moments/detail.vue:455", "删除评论失败：评论ID为空");
          return;
        }
        uni.showModal({
          title: "确认删除",
          content: "确定要删除这条评论吗？",
          success: async (res) => {
            if (res.confirm) {
              try {
                await deleteComment(commentId);
                await fetchCommentList();
                if (momentDetail.value) {
                  momentDetail.value.commentCount = Math.max(0, (momentDetail.value.commentCount || 1) - 1);
                }
                uni.showToast({
                  title: "删除成功",
                  icon: "success"
                });
              } catch (error) {
                formatAppLog("error", "at pages/moments/detail.vue:480", "删除评论失败", error);
                let errorMsg = "删除失败，请重试";
                if (error && error.message) {
                  if (error.message.includes("权限")) {
                    errorMsg = "您没有权限删除该评论";
                  } else if (error.message.includes("不存在")) {
                    errorMsg = "该评论已不存在";
                  }
                }
                uni.showToast({
                  title: errorMsg,
                  icon: "none"
                });
              }
            }
          }
        });
      };
      const handleDeleteMoment = () => {
        if (!momentId.value) {
          formatAppLog("error", "at pages/moments/detail.vue:504", "删除动态失败：动态ID为空");
          return;
        }
        uni.showModal({
          title: "确认删除",
          content: "确定要删除这条动态吗？",
          success: async (res) => {
            if (res.confirm) {
              try {
                await deleteMoment(momentId.value);
                uni.showToast({
                  title: "删除成功",
                  icon: "success"
                });
                setTimeout(() => {
                  uni.navigateBack();
                }, 1500);
              } catch (error) {
                formatAppLog("error", "at pages/moments/detail.vue:526", "删除动态失败", error);
                let errorMsg = "删除失败，请重试";
                if (error && error.message) {
                  if (error.message.includes("权限")) {
                    errorMsg = "您没有权限删除该动态";
                  } else if (error.message.includes("不存在")) {
                    errorMsg = "该动态已不存在";
                  }
                }
                uni.showToast({
                  title: errorMsg,
                  icon: "none"
                });
              }
            }
          }
        });
      };
      const previewImage = (images, index) => {
        if (!images || !Array.isArray(images) || images.length === 0) {
          formatAppLog("warn", "at pages/moments/detail.vue:550", "预览图片失败：图片列表为空或无效");
          return;
        }
        try {
          const urls = images.filter(Boolean).map((img) => getFullImageUrl2(img));
          if (urls.length === 0) {
            formatAppLog("warn", "at pages/moments/detail.vue:559", "预览图片失败：处理后的图片URL列表为空");
            return;
          }
          const validIndex = index >= 0 && index < urls.length ? index : 0;
          formatAppLog("log", "at pages/moments/detail.vue:566", "预览图片，当前索引:", validIndex, "图片列表:", urls);
          uni.previewImage({
            current: urls[validIndex],
            urls,
            success: () => {
              formatAppLog("log", "at pages/moments/detail.vue:572", "图片预览成功");
            },
            fail: (err) => {
              formatAppLog("error", "at pages/moments/detail.vue:575", "图片预览失败", err);
              uni.showToast({
                title: "图片预览失败",
                icon: "none"
              });
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:583", "图片预览出错", error);
          uni.showToast({
            title: "图片预览出错",
            icon: "none"
          });
        }
      };
      const shareMoment = () => {
        var _a, _b;
        if (!momentDetail.value || !momentDetail.value.moment) {
          uni.showToast({
            title: "无法分享该动态",
            icon: "none"
          });
          return;
        }
        let shareContent = momentDetail.value.moment.content || "";
        if (shareContent.length > 50) {
          shareContent = shareContent.substring(0, 50) + "...";
        }
        const shareTitle = `来自${((_a = momentDetail.value.user) == null ? void 0 : _a.nickname) || ((_b = momentDetail.value.user) == null ? void 0 : _b.username) || "用户"}的动态`;
        const shareImageUrl = momentDetail.value.imageUrls && momentDetail.value.imageUrls.length > 0 ? getFullImageUrl2(momentDetail.value.imageUrls[0]) : "";
        const path = `/pages/moments/detail?id=${momentId.value}`;
        uni.getProvider({
          service: "share",
          success: (res) => {
            formatAppLog("log", "at pages/moments/detail.vue:622", "支持的分享服务提供商:", res.provider);
            if (res.provider && res.provider.length > 0) {
              uni.share({
                provider: res.provider[0],
                type: 0,
                // 图文分享
                title: shareTitle,
                scene: "WXSceneSession",
                // 分享到聊天界面
                summary: shareContent,
                imageUrl: shareImageUrl,
                href: path,
                success: () => {
                  formatAppLog("log", "at pages/moments/detail.vue:635", "分享成功");
                  uni.showToast({
                    title: "分享成功",
                    icon: "success"
                  });
                },
                fail: (err) => {
                  formatAppLog("error", "at pages/moments/detail.vue:642", "分享失败", err);
                  handleShareFallback(path);
                }
              });
            } else {
              handleShareFallback(path);
            }
          },
          fail: () => {
            handleShareFallback(path);
          }
        });
      };
      const handleShareFallback = (path) => {
        uni.showModal({
          title: "分享提示",
          content: "当前环境不支持直接分享，是否复制动态链接？",
          success: (res) => {
            if (res.confirm) {
              let shareUrl = path;
              if (typeof window !== "undefined" && window.location) {
                const origin = window.location.origin;
                const appPath = window.location.pathname.split("/").slice(0, -2).join("/");
                shareUrl = `${origin}${appPath}/#${path}`;
              }
              uni.setClipboardData({
                data: shareUrl,
                success: () => {
                  uni.showToast({
                    title: "链接已复制",
                    icon: "success"
                  });
                }
              });
            }
          }
        });
      };
      const handleRefresh = async () => {
        formatAppLog("log", "at pages/moments/detail.vue:690", "刷新动态详情页");
        isLoading.value = true;
        try {
          await Promise.all([
            fetchMomentDetail(),
            fetchLikeList(),
            fetchCommentList()
          ]);
          uni.showToast({
            title: "刷新成功",
            icon: "success",
            duration: 1e3
          });
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:706", "刷新数据失败", error);
          uni.showToast({
            title: "刷新失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        }
      };
      function onPullDownRefresh() {
        formatAppLog("log", "at pages/moments/detail.vue:720", "执行下拉刷新");
        if (momentId.value) {
          loadMomentData();
        } else {
          uni.stopPullDownRefresh();
        }
      }
      const handlePageLoad = (options) => {
        formatAppLog("log", "at pages/moments/detail.vue:730", "页面加载参数:", options);
        if (options && (options.id || options.momentId)) {
          momentId.value = options.id || options.momentId;
          formatAppLog("log", "at pages/moments/detail.vue:734", "成功获取动态ID:", momentId.value);
          loadMomentData();
          return true;
        } else {
          formatAppLog("error", "at pages/moments/detail.vue:740", "无法从options中获取动态ID:", options);
          handleMissingId();
          return false;
        }
      };
      const loadMomentData = () => {
        if (!momentId.value) {
          formatAppLog("error", "at pages/moments/detail.vue:749", "动态ID为空，无法加载数据");
          handleMissingId();
          return;
        }
        formatAppLog("log", "at pages/moments/detail.vue:754", "准备加载动态数据，ID:", momentId.value);
        isLoading.value = true;
        isLoadFailed.value = false;
        errorMessage.value = "";
        Promise.all([
          fetchMomentDetail().catch((error) => {
            formatAppLog("error", "at pages/moments/detail.vue:762", "获取动态详情失败:", error);
            throw error;
          }),
          fetchLikeList().catch((error) => {
            formatAppLog("error", "at pages/moments/detail.vue:766", "获取点赞列表失败:", error);
            return [];
          }),
          fetchCommentList().catch((error) => {
            formatAppLog("error", "at pages/moments/detail.vue:771", "获取评论列表失败:", error);
            return [];
          })
        ]).catch((error) => {
          formatAppLog("error", "at pages/moments/detail.vue:776", "加载数据失败:", error);
          isLoadFailed.value = true;
          errorMessage.value = (error == null ? void 0 : error.message) || "加载数据失败，请稍后重试";
        }).finally(() => {
          isLoading.value = false;
          uni.stopPullDownRefresh();
        });
      };
      function onLoad(options) {
        formatAppLog("log", "at pages/moments/detail.vue:788", "页面onLoad, 参数:", options);
        handlePageLoad(options);
      }
      vue.onMounted(() => {
        formatAppLog("log", "at pages/moments/detail.vue:795", "页面onMounted");
        if (momentId.value) {
          formatAppLog("log", "at pages/moments/detail.vue:799", "已存在动态ID，无需再次获取:", momentId.value);
          return;
        }
        try {
          const pages = getCurrentPages();
          if (pages && pages.length > 0) {
            const page = pages[pages.length - 1];
            if (page && page.options) {
              formatAppLog("log", "at pages/moments/detail.vue:810", "从getCurrentPages获取参数:", page.options);
              return handlePageLoad(page.options);
            }
            if (page && page.$route && page.$route.query) {
              formatAppLog("log", "at pages/moments/detail.vue:816", "从Vue $route获取参数:", page.$route.query);
              return handlePageLoad(page.$route.query);
            }
          }
          if (typeof window !== "undefined" && window.location && window.location.href) {
            try {
              const url = new URL(window.location.href);
              const id = url.searchParams.get("id") || url.searchParams.get("momentId");
              if (id) {
                formatAppLog("log", "at pages/moments/detail.vue:827", "从URL获取参数:", { id });
                return handlePageLoad({ id });
              }
              const pathMatch = window.location.href.match(/\/detail\/([^\/\?]+)/);
              if (pathMatch && pathMatch[1]) {
                formatAppLog("log", "at pages/moments/detail.vue:834", "从URL路径获取参数:", { id: pathMatch[1] });
                return handlePageLoad({ id: pathMatch[1] });
              }
            } catch (err) {
              formatAppLog("warn", "at pages/moments/detail.vue:838", "尝试从URL获取参数失败:", err);
            }
          }
          try {
            const savedId = uni.getStorageSync("current_moment_id");
            if (savedId) {
              formatAppLog("log", "at pages/moments/detail.vue:846", "从本地存储获取到动态ID:", savedId);
              return handlePageLoad({ id: savedId });
            }
          } catch (err) {
            formatAppLog("error", "at pages/moments/detail.vue:850", "从本地存储获取动态ID失败:", err);
          }
          formatAppLog("error", "at pages/moments/detail.vue:853", "通过所有方法都无法获取页面参数");
          handleMissingId();
        } catch (error) {
          formatAppLog("error", "at pages/moments/detail.vue:856", "获取页面参数时发生错误:", error);
          handleMissingId();
        }
      });
      const handleMissingId = () => {
        isLoadFailed.value = true;
        errorMessage.value = "无法获取动态信息";
        uni.showToast({
          title: "无法获取动态信息",
          icon: "none"
        });
      };
      __expose({
        onPullDownRefresh,
        onLoad
      });
      const __returned__ = { userStore, momentId, momentDetail, activeTab, likeList, commentList, commentContent, hasLiked, isLoading, isSubmittingComment, isOwnMoment, isLoadFailed, errorMessage, getFullImageUrl: getFullImageUrl2, handleBack, showActionMenu, getCssGridClass, canDeleteComment, promptDeleteComment, navigateToUserProfile, switchTab, formatTime: formatTime2, fetchMomentDetail, fetchLikeList, fetchCommentList, handleToggleLike, handleSubmitComment, handleDeleteComment, handleDeleteMoment, previewImage, shareMoment, handleShareFallback, handleRefresh, onPullDownRefresh, handlePageLoad, loadMomentData, onLoad, handleMissingId, ref: vue.ref, onMounted: vue.onMounted, get getMomentDetail() {
        return getMomentDetail;
      }, get getMomentLikes() {
        return getMomentLikes;
      }, get getMomentComments() {
        return getMomentComments;
      }, get toggleLikeMoment() {
        return toggleLikeMoment;
      }, get commentMoment() {
        return commentMoment;
      }, get deleteMoment() {
        return deleteMoment;
      }, get deleteComment() {
        return deleteComment;
      }, get useUserStore() {
        return useUserStore;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$9(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    return vue.openBlock(), vue.createElementBlock("view", { class: "detail-container" }, [
      vue.createCommentVNode(" 自定义导航栏 "),
      vue.createElementVNode("view", { class: "navbar safe-area-top" }, [
        vue.createElementVNode("view", {
          class: "nav-left",
          onClick: $setup.handleBack
        }, [
          vue.createElementVNode("text", { class: "fa-icon" }, "")
        ]),
        vue.createElementVNode("view", { class: "nav-title" }, "动态详情"),
        vue.createElementVNode("view", { class: "nav-right" }, [
          $setup.momentDetail && !$setup.isLoadFailed ? (vue.openBlock(), vue.createElementBlock("text", {
            key: 0,
            class: "fa-icon",
            onClick: $setup.shareMoment
          }, "")) : vue.createCommentVNode("v-if", true),
          $setup.isOwnMoment ? (vue.openBlock(), vue.createElementBlock("text", {
            key: 1,
            class: "fa-icon",
            style: { "margin-left": "20rpx" },
            onClick: $setup.showActionMenu
          }, "")) : vue.createCommentVNode("v-if", true)
        ])
      ]),
      vue.createCommentVNode(" 加载中状态 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", { class: "fa-icon loading-icon spin" }, ""),
        vue.createElementVNode("text", null, "加载中...")
      ])) : $setup.isLoadFailed ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 加载失败状态 "),
          vue.createElementVNode("view", { class: "error-container" }, [
            vue.createElementVNode("text", { class: "fa-icon error-icon" }, ""),
            vue.createElementVNode(
              "text",
              { class: "error-text" },
              vue.toDisplayString($setup.errorMessage || "加载失败"),
              1
              /* TEXT */
            ),
            vue.createElementVNode("button", {
              class: "retry-button",
              onClick: $setup.loadMomentData
            }, "重新加载"),
            vue.createElementVNode("button", {
              class: "back-button",
              onClick: $setup.handleBack
            }, "返回")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : !$setup.momentDetail ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 未找到动态 "),
          vue.createElementVNode("view", { class: "not-found" }, [
            vue.createElementVNode("text", { class: "fa-icon error-icon" }, ""),
            vue.createElementVNode("text", null, "未找到动态或已被删除"),
            vue.createElementVNode("button", {
              class: "back-button",
              onClick: $setup.handleBack
            }, "返回")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 3 },
        [
          vue.createCommentVNode(" 动态内容 "),
          vue.createElementVNode("view", { class: "content-wrapper" }, [
            vue.createCommentVNode(" 动态信息卡片 "),
            vue.createElementVNode("view", { class: "moment-card" }, [
              vue.createElementVNode("view", { class: "moment-header" }, [
                vue.createElementVNode("image", {
                  class: "avatar",
                  src: $setup.getFullImageUrl(((_a = $setup.momentDetail.user) == null ? void 0 : _a.avatarUrl) || "/static/default-avatar.png"),
                  mode: "aspectFill",
                  onClick: _cache[0] || (_cache[0] = ($event) => {
                    var _a2;
                    return $setup.navigateToUserProfile((_a2 = $setup.momentDetail.user) == null ? void 0 : _a2.id);
                  })
                }, null, 8, ["src"]),
                vue.createElementVNode("view", { class: "user-info" }, [
                  vue.createElementVNode(
                    "view",
                    { class: "username" },
                    vue.toDisplayString(((_b = $setup.momentDetail.user) == null ? void 0 : _b.nickname) || ((_c = $setup.momentDetail.user) == null ? void 0 : _c.username) || "用户"),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", { class: "publish-time" }, [
                    vue.createTextVNode(
                      vue.toDisplayString($setup.formatTime((_d = $setup.momentDetail.moment) == null ? void 0 : _d.createdAt)) + " ",
                      1
                      /* TEXT */
                    ),
                    ((_e = $setup.momentDetail.moment) == null ? void 0 : _e.visibility) ? (vue.openBlock(), vue.createElementBlock(
                      "text",
                      {
                        key: 0,
                        class: "visibility-badge"
                      },
                      vue.toDisplayString(((_f = $setup.momentDetail.moment) == null ? void 0 : _f.visibility) === "FRIENDS" ? "朋友可见" : ((_g = $setup.momentDetail.moment) == null ? void 0 : _g.visibility) === "PRIVATE" ? "仅自己可见" : "公开"),
                      1
                      /* TEXT */
                    )) : vue.createCommentVNode("v-if", true)
                  ])
                ])
              ]),
              vue.createElementVNode(
                "view",
                { class: "moment-content" },
                vue.toDisplayString((_h = $setup.momentDetail.moment) == null ? void 0 : _h.content),
                1
                /* TEXT */
              ),
              $setup.momentDetail.imageUrls && $setup.momentDetail.imageUrls.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "image-grid"
              }, [
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList($setup.momentDetail.imageUrls, (img, index) => {
                    return vue.openBlock(), vue.createElementBlock("image", {
                      key: index,
                      src: $setup.getFullImageUrl(img),
                      class: vue.normalizeClass(["moment-image", `grid-${$setup.getCssGridClass($setup.momentDetail.imageUrls.length)}`]),
                      mode: "aspectFill",
                      onClick: ($event) => $setup.previewImage($setup.momentDetail.imageUrls, index)
                    }, null, 10, ["src", "onClick"]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])) : vue.createCommentVNode("v-if", true),
              vue.createElementVNode("view", { class: "interaction-stats" }, [
                vue.createElementVNode("view", { class: "stat-item" }, [
                  vue.createElementVNode("text", { class: "fa-icon" }, ""),
                  vue.createElementVNode(
                    "text",
                    null,
                    vue.toDisplayString($setup.momentDetail.commentCount || 0) + " 条评论",
                    1
                    /* TEXT */
                  )
                ]),
                vue.createElementVNode("view", { class: "stat-item" }, [
                  vue.createElementVNode(
                    "text",
                    {
                      class: vue.normalizeClass(["fa-icon", { "liked": $setup.hasLiked }])
                    },
                    vue.toDisplayString($setup.hasLiked ? "" : ""),
                    3
                    /* TEXT, CLASS */
                  ),
                  vue.createElementVNode(
                    "text",
                    null,
                    vue.toDisplayString($setup.momentDetail.likeCount || 0) + " 次点赞",
                    1
                    /* TEXT */
                  )
                ])
              ])
            ]),
            vue.createCommentVNode(" 标签页 "),
            vue.createElementVNode("view", { class: "action-tabs" }, [
              vue.createElementVNode(
                "view",
                {
                  class: vue.normalizeClass(["tab-item", { active: $setup.activeTab === "comment" }]),
                  onClick: _cache[1] || (_cache[1] = ($event) => $setup.switchTab("comment"))
                },
                [
                  vue.createElementVNode("text", { class: "tab-icon" }, ""),
                  vue.createElementVNode("text", null, "评论")
                ],
                2
                /* CLASS */
              ),
              vue.createElementVNode(
                "view",
                {
                  class: vue.normalizeClass(["tab-item", { active: $setup.activeTab === "like" }]),
                  onClick: _cache[2] || (_cache[2] = ($event) => $setup.switchTab("like"))
                },
                [
                  vue.createElementVNode(
                    "text",
                    { class: "tab-icon" },
                    vue.toDisplayString($setup.hasLiked ? "" : ""),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("text", null, "点赞")
                ],
                2
                /* CLASS */
              )
            ]),
            vue.createCommentVNode(" 标签页内容 "),
            vue.createElementVNode("view", { class: "tab-content" }, [
              vue.createCommentVNode(" 评论列表 "),
              $setup.activeTab === "comment" ? (vue.openBlock(), vue.createElementBlock("view", {
                key: 0,
                class: "comment-list"
              }, [
                $setup.commentList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                  key: 0,
                  class: "empty-tip"
                }, " 暂无评论，快来抢沙发吧！ ")) : vue.createCommentVNode("v-if", true),
                (vue.openBlock(true), vue.createElementBlock(
                  vue.Fragment,
                  null,
                  vue.renderList($setup.commentList, (comment, index) => {
                    var _a2, _b2, _c2, _d2, _e2, _f2;
                    return vue.openBlock(), vue.createElementBlock("view", {
                      class: "comment-item",
                      key: ((_a2 = comment.comment) == null ? void 0 : _a2.id) || index
                    }, [
                      vue.createElementVNode("image", {
                        class: "user-avatar",
                        src: $setup.getFullImageUrl(((_b2 = comment.user) == null ? void 0 : _b2.avatarUrl) || "/static/default-avatar.png"),
                        mode: "aspectFill",
                        onClick: ($event) => {
                          var _a3;
                          return $setup.navigateToUserProfile((_a3 = comment.user) == null ? void 0 : _a3.id);
                        }
                      }, null, 8, ["src", "onClick"]),
                      vue.createElementVNode("view", { class: "comment-content" }, [
                        vue.createElementVNode("view", { class: "comment-header" }, [
                          vue.createElementVNode(
                            "view",
                            { class: "user-nickname" },
                            vue.toDisplayString(((_c2 = comment.user) == null ? void 0 : _c2.nickname) || ((_d2 = comment.user) == null ? void 0 : _d2.username) || "用户"),
                            1
                            /* TEXT */
                          ),
                          vue.createElementVNode(
                            "view",
                            { class: "comment-time" },
                            vue.toDisplayString($setup.formatTime((_e2 = comment.comment) == null ? void 0 : _e2.createdAt)),
                            1
                            /* TEXT */
                          )
                        ]),
                        vue.createElementVNode(
                          "view",
                          { class: "comment-text" },
                          vue.toDisplayString((_f2 = comment.comment) == null ? void 0 : _f2.content),
                          1
                          /* TEXT */
                        )
                      ]),
                      $setup.canDeleteComment(comment) ? (vue.openBlock(), vue.createElementBlock("view", {
                        key: 0,
                        class: "delete-btn",
                        onClick: vue.withModifiers(($event) => {
                          var _a3;
                          return $setup.promptDeleteComment((_a3 = comment.comment) == null ? void 0 : _a3.id);
                        }, ["stop"])
                      }, " 删除 ", 8, ["onClick"])) : vue.createCommentVNode("v-if", true)
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])) : (vue.openBlock(), vue.createElementBlock(
                vue.Fragment,
                { key: 1 },
                [
                  vue.createCommentVNode(" 点赞列表 "),
                  vue.createElementVNode("view", { class: "like-list" }, [
                    $setup.likeList.length === 0 ? (vue.openBlock(), vue.createElementBlock("view", {
                      key: 0,
                      class: "empty-tip"
                    }, " 暂无点赞，成为第一个点赞的人吧~ ")) : vue.createCommentVNode("v-if", true),
                    (vue.openBlock(true), vue.createElementBlock(
                      vue.Fragment,
                      null,
                      vue.renderList($setup.likeList, (user, index) => {
                        return vue.openBlock(), vue.createElementBlock("view", {
                          class: "like-item",
                          key: user.id || index,
                          onClick: ($event) => $setup.navigateToUserProfile(user.id)
                        }, [
                          vue.createElementVNode("image", {
                            class: "user-avatar",
                            src: $setup.getFullImageUrl(user.avatarUrl || "/static/default-avatar.png"),
                            mode: "aspectFill"
                          }, null, 8, ["src"]),
                          vue.createElementVNode(
                            "view",
                            { class: "user-nickname" },
                            vue.toDisplayString(user.nickname || user.username || "用户"),
                            1
                            /* TEXT */
                          )
                        ], 8, ["onClick"]);
                      }),
                      128
                      /* KEYED_FRAGMENT */
                    ))
                  ])
                ],
                2112
                /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
              ))
            ])
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )),
      vue.createCommentVNode(" 底部评论栏 "),
      $setup.momentDetail && !$setup.isLoadFailed ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 4,
        class: "bottom-action-bar"
      }, [
        vue.createElementVNode(
          "view",
          {
            class: vue.normalizeClass(["like-btn", { "liked": $setup.hasLiked }]),
            onClick: $setup.handleToggleLike
          },
          [
            vue.createElementVNode("text", { class: "action-icon" }, [
              vue.createElementVNode(
                "i",
                {
                  class: vue.normalizeClass($setup.hasLiked ? "fas fa-thumbs-up liked" : "far fa-thumbs-up")
                },
                null,
                2
                /* CLASS */
              )
            ])
          ],
          2
          /* CLASS */
        ),
        vue.withDirectives(vue.createElementVNode("input", {
          class: "comment-input",
          "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.commentContent = $event),
          placeholder: "写评论...",
          disabled: $setup.isSubmittingComment,
          "confirm-type": "send",
          onConfirm: $setup.handleSubmitComment
        }, null, 40, ["disabled"]), [
          [vue.vModelText, $setup.commentContent]
        ]),
        vue.createElementVNode("button", {
          class: vue.normalizeClass(["submit-btn", { "disabled": !$setup.commentContent || !$setup.commentContent.trim() || $setup.isSubmittingComment }]),
          disabled: !$setup.commentContent || !$setup.commentContent.trim() || $setup.isSubmittingComment,
          onClick: $setup.handleSubmitComment
        }, "发送", 10, ["disabled"])
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesMomentsDetail = /* @__PURE__ */ _export_sfc(_sfc_main$9, [["render", _sfc_render$9], ["__scopeId", "data-v-0010994e"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/moments/detail.vue"]]);
  const _sfc_main$8 = {
    __name: "chatroom",
    setup(__props, { expose: __expose }) {
      const targetId = vue.ref("");
      const targetName = vue.ref("");
      const avatar = vue.ref("");
      const type = vue.ref("private");
      const conversationType = vue.ref("private");
      const targetInfo = vue.reactive({
        id: "",
        name: "聊天",
        avatar: "/static/default-avatar.png"
      });
      const userStore = useUserStore();
      const currentUser = vue.computed(() => userStore.userInfo);
      const messageList = vue.ref([]);
      const lastMessageId = vue.ref(null);
      const hasMore = vue.ref(true);
      const isLoading = vue.ref(true);
      const isLoadingMore = vue.ref(false);
      const isWebSocketConnected = vue.ref(false);
      const refreshIntervalId = vue.ref(null);
      const lastReceivedMessageIds = vue.ref(/* @__PURE__ */ new Set());
      const scrollTop = vue.ref(0);
      const messageContent = vue.ref("");
      const sending = vue.ref(false);
      const showEmojiPicker = vue.ref(false);
      const emojis = vue.ref([
        "😀",
        "😃",
        "😄",
        "😁",
        "😆",
        "😅",
        "🤣",
        "😂",
        "🙂",
        "🙃",
        "😉",
        "😊",
        "😇",
        "🥰",
        "😍",
        "🤩",
        "😘",
        "😗",
        "😚",
        "😙",
        "😋",
        "😛",
        "😜",
        "🤪",
        "😝",
        "🤑",
        "🤗",
        "🤭",
        "🤫",
        "🤔",
        "🤐",
        "🤨",
        "😐",
        "😑",
        "😶",
        "😏",
        "😒",
        "🙄",
        "😬",
        "🤥",
        "😌",
        "😔",
        "😪",
        "🤤",
        "😴",
        "😷",
        "🤒",
        "🤕",
        "🤢",
        "🤮",
        "🤧",
        "🥵",
        "🥶",
        "🥴",
        "😵",
        "🤯",
        "🤠",
        "🥳",
        "😎",
        "🤓",
        "👋",
        "👌",
        "✌️",
        "🤞",
        "🤟",
        "🤘",
        "👍",
        "👎",
        "👏",
        "🙏"
      ]);
      const fileInputRef = vue.ref(null);
      const showFileOptions = vue.ref(false);
      const isUploading = vue.ref(false);
      const uploadProgress = vue.ref(0);
      const isAutoScrolling = vue.ref(false);
      const userAvatarCache = vue.reactive({});
      const fetchUserAvatar = async (userId) => {
        if (!userId)
          return null;
        if (userAvatarCache[userId]) {
          return userAvatarCache[userId];
        }
        try {
          const userInfo2 = await getUserById(userId);
          if (userInfo2 && userInfo2.avatarUrl) {
            userAvatarCache[userId] = userInfo2.avatarUrl;
            return userInfo2.avatarUrl;
          }
          return null;
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:97", `获取用户(ID=${userId})头像失败:`, error);
          return null;
        }
      };
      const handleBack = () => {
        formatAppLog("log", "at pages/chatroom/chatroom.vue:104", "返回按钮点击");
        uni.navigateBack({
          delta: 1,
          fail: (err) => {
            formatAppLog("error", "at pages/chatroom/chatroom.vue:108", "返回失败:", err);
            uni.switchTab({
              url: "/pages/message-list/message-list"
            });
          }
        });
      };
      const checkLoginStatus = () => {
        const hasToken = !!getTokenFromStorage();
        return hasToken;
      };
      const markMessagesAsRead = async () => {
        try {
          if (conversationType.value === "private") {
            await markPrivateMessagesAsRead(targetInfo.id);
          } else {
            await markGroupMessagesAsRead(targetInfo.id);
          }
          formatAppLog("log", "at pages/chatroom/chatroom.vue:131", "标记消息已读成功");
          messageNotification.refresh();
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:136", "标记消息已读失败:", error);
        }
      };
      const initMessages = async () => {
        try {
          isLoading.value = true;
          if (!checkLoginStatus()) {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:147", "用户未登录，无法获取聊天记录");
            isLoading.value = false;
            return;
          }
          await markMessagesAsRead();
          let result;
          if (conversationType.value === "private") {
            result = await getPrivateMessageHistory(targetInfo.id);
          } else {
            result = await getGroupMessageHistory(targetInfo.id);
          }
          if (result && result.length > 0) {
            const messageIds = new Set(result.map((msg) => msg.id));
            if (messageIds.size !== result.length) {
              formatAppLog("warn", "at pages/chatroom/chatroom.vue:169", "检测到重复消息，去重处理中...");
              const uniqueMessages = /* @__PURE__ */ new Map();
              result.forEach((msg) => uniqueMessages.set(msg.id, msg));
              result = Array.from(uniqueMessages.values());
            }
            const avatarPromises = result.map(async (msg) => {
              if (isCurrentUser(msg.senderId) && currentUser.value && currentUser.value.avatarUrl) {
                msg.senderAvatar = currentUser.value.avatarUrl;
              } else {
                if (msg.sender && msg.sender.avatarUrl) {
                  msg.senderAvatar = msg.sender.avatarUrl;
                } else if (msg.senderId) {
                  const avatarUrl = await fetchUserAvatar(msg.senderId);
                  if (avatarUrl) {
                    msg.senderAvatar = avatarUrl;
                  }
                }
              }
              formatAppLog("log", "at pages/chatroom/chatroom.vue:197", `处理消息ID: ${msg.id}, 发送者: ${msg.senderId}, 头像: ${msg.senderAvatar || "无"}`);
            });
            await Promise.all(avatarPromises);
            result.forEach((msg) => lastReceivedMessageIds.value.add(msg.id));
            messageList.value = result.reverse();
            lastMessageId.value = result[0].id;
            hasMore.value = true;
          } else {
            messageList.value = [];
            hasMore.value = false;
          }
          formatAppLog("log", "at pages/chatroom/chatroom.vue:215", "获取聊天记录成功", messageList.value);
          setTimeout(scrollToBottom, 100);
          setTimeout(scrollToBottom, 300);
          setTimeout(scrollToBottom, 500);
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:222", "获取聊天记录失败:", error);
          uni.showToast({
            title: "获取聊天记录失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const handleWebSocketMessage = async (message) => {
        formatAppLog("log", "at pages/chatroom/chatroom.vue:234", "收到WebSocket消息:", message);
        if (message.type === "private_message" && conversationType.value === "private") {
          const msgData = message.data;
          if (msgData.senderId === targetInfo.id && msgData.receiverId === currentUser.value.id || msgData.receiverId === targetInfo.id && msgData.senderId === currentUser.value.id) {
            if (!lastReceivedMessageIds.value.has(msgData.id)) {
              lastReceivedMessageIds.value.add(msgData.id);
              if (isCurrentUser(msgData.senderId) && currentUser.value && currentUser.value.avatarUrl) {
                msgData.senderAvatar = currentUser.value.avatarUrl;
              } else if (msgData.sender && msgData.sender.avatarUrl) {
                msgData.senderAvatar = msgData.sender.avatarUrl;
              } else if (msgData.senderId) {
                const avatarUrl = await fetchUserAvatar(msgData.senderId);
                if (avatarUrl) {
                  msgData.senderAvatar = avatarUrl;
                }
              }
              messageList.value.push(msgData);
              markMessagesAsRead();
              setTimeout(scrollToBottom, 100);
            } else {
              formatAppLog("log", "at pages/chatroom/chatroom.vue:270", "消息已存在，跳过添加", msgData.id);
            }
          }
        } else if (message.type === "group_message" && conversationType.value === "group") {
          const msgData = message.data;
          if (msgData.groupId === targetInfo.id) {
            if (!lastReceivedMessageIds.value.has(msgData.id)) {
              lastReceivedMessageIds.value.add(msgData.id);
              if (isCurrentUser(msgData.senderId) && currentUser.value && currentUser.value.avatarUrl) {
                msgData.senderAvatar = currentUser.value.avatarUrl;
              } else if (msgData.sender && msgData.sender.avatarUrl) {
                msgData.senderAvatar = msgData.sender.avatarUrl;
              } else if (msgData.senderId) {
                const avatarUrl = await fetchUserAvatar(msgData.senderId);
                if (avatarUrl) {
                  msgData.senderAvatar = avatarUrl;
                }
              }
              messageList.value.push(msgData);
              markMessagesAsRead();
              setTimeout(scrollToBottom, 100);
            } else {
              formatAppLog("log", "at pages/chatroom/chatroom.vue:304", "消息已存在，跳过添加", msgData.id);
            }
          }
        }
      };
      const handleConnectionChange = (isConnected) => {
        isWebSocketConnected.value = isConnected;
        formatAppLog("log", "at pages/chatroom/chatroom.vue:313", "WebSocket连接状态:", isConnected ? "已连接" : "已断开");
      };
      const initWebSocket = () => {
        if (checkLoginStatus()) {
          websocketClient.connect();
          websocketClient.addMessageListener(handleWebSocketMessage);
          websocketClient.addConnectionListener(handleConnectionChange);
        }
      };
      const loadMoreMessages = async () => {
        if (!hasMore.value || isLoadingMore.value)
          return;
        try {
          isLoadingMore.value = true;
          let result;
          if (conversationType.value === "private") {
            result = await getPrivateMessageHistory(targetInfo.id, lastMessageId.value);
          } else {
            result = await getGroupMessageHistory(targetInfo.id, lastMessageId.value);
          }
          if (result && result.length > 0) {
            const avatarPromises = result.map(async (msg) => {
              if (isCurrentUser(msg.senderId) && currentUser.value && currentUser.value.avatarUrl) {
                msg.senderAvatar = currentUser.value.avatarUrl;
              } else {
                if (msg.sender && msg.sender.avatarUrl) {
                  msg.senderAvatar = msg.sender.avatarUrl;
                } else if (msg.senderId) {
                  const avatarUrl = await fetchUserAvatar(msg.senderId);
                  if (avatarUrl) {
                    msg.senderAvatar = avatarUrl;
                  }
                }
              }
            });
            await Promise.all(avatarPromises);
            messageList.value = [...result.reverse(), ...messageList.value];
            lastMessageId.value = result[0].id;
          } else {
            hasMore.value = false;
          }
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:377", "加载更多聊天记录失败:", error);
          uni.showToast({
            title: "加载更多失败",
            icon: "none"
          });
        } finally {
          isLoadingMore.value = false;
        }
      };
      const startRefreshInterval = () => {
        if (refreshIntervalId.value) {
          clearInterval(refreshIntervalId.value);
        }
        refreshIntervalId.value = setInterval(() => {
          if (!isWebSocketConnected.value) {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:396", "WebSocket未连接，尝试刷新消息");
            initMessages();
          }
        }, 1e4);
      };
      const sendMessage = async () => {
        if (!messageContent.value.trim()) {
          return;
        }
        if (!checkLoginStatus()) {
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          return;
        }
        try {
          sending.value = true;
          const content = messageContent.value;
          const contentType = "text";
          const messageToSend = messageContent.value;
          messageContent.value = "";
          const tempId = "temp-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
          const tempMessage = {
            id: tempId,
            senderId: currentUser.value.id,
            receiverId: conversationType.value === "private" ? targetInfo.id : null,
            groupId: conversationType.value === "group" ? targetInfo.id : null,
            content: messageToSend,
            contentType,
            sentAt: (/* @__PURE__ */ new Date()).toISOString(),
            sending: true
          };
          messageList.value.push(tempMessage);
          scrollToBottom();
          let result;
          if (conversationType.value === "private") {
            result = await sendPrivateMessage(targetInfo.id, messageToSend, contentType);
          } else {
            result = await sendGroupMessage(targetInfo.id, messageToSend, contentType);
          }
          const index = messageList.value.findIndex((msg) => msg.id === tempId);
          if (index !== -1) {
            lastReceivedMessageIds.value.add(result.id);
            messageList.value.splice(index, 1, {
              ...result,
              sending: false
            });
          }
          try {
            if (conversationType.value === "private") {
              await updatePrivateConversation(targetInfo.id, result.id);
            } else {
              await updateGroupConversation(targetInfo.id, result.id);
            }
            formatAppLog("log", "at pages/chatroom/chatroom.vue:470", "会话更新成功");
          } catch (err) {
            formatAppLog("error", "at pages/chatroom/chatroom.vue:472", "会话更新失败:", err);
          }
          formatAppLog("log", "at pages/chatroom/chatroom.vue:476", "发送消息成功", result);
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:478", "发送消息失败:", error);
          uni.showToast({
            title: "发送失败",
            icon: "none"
          });
          const index = messageList.value.findIndex((msg) => msg.sending === true);
          if (index !== -1) {
            messageList.value[index].sending = false;
            messageList.value[index].failed = true;
          }
        } finally {
          sending.value = false;
        }
      };
      const resendMessage = async (message, index) => {
        try {
          messageList.value[index].sending = true;
          messageList.value[index].failed = false;
          const content = message.content;
          const contentType = message.contentType;
          let result;
          if (conversationType.value === "private") {
            result = await sendPrivateMessage(targetInfo.id, content, contentType);
          } else {
            result = await sendGroupMessage(targetInfo.id, content, contentType);
          }
          messageList.value.splice(index, 1, {
            ...result,
            sending: false,
            failed: false
          });
          formatAppLog("log", "at pages/chatroom/chatroom.vue:519", "重发消息成功", result);
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:521", "重发消息失败:", error);
          messageList.value[index].sending = false;
          messageList.value[index].failed = true;
          uni.showToast({
            title: "重发失败",
            icon: "none"
          });
        }
      };
      const handleSend = () => {
        sendMessage();
      };
      const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      };
      const scrollToBottom = () => {
        try {
          isAutoScrolling.value = true;
          scrollTop.value = 999999999;
          if (messageList.value.length > 0) {
            const lastMessageId2 = messageList.value[messageList.value.length - 1].id;
            vue.nextTick(() => {
              const query = uni.createSelectorQuery();
              query.select(`#msg-${lastMessageId2}`).boundingClientRect();
              query.selectViewport().scrollOffset();
              query.exec((res) => {
                if (res && res[0]) {
                  formatAppLog("log", "at pages/chatroom/chatroom.vue:568", "滚动到底部，最后一条消息:", lastMessageId2);
                  setTimeout(() => {
                    scrollTop.value = 999999999;
                    isAutoScrolling.value = false;
                  }, 100);
                } else {
                  formatAppLog("warn", "at pages/chatroom/chatroom.vue:576", "未找到最后一条消息元素");
                  isAutoScrolling.value = false;
                }
              });
            });
          } else {
            setTimeout(() => {
              isAutoScrolling.value = false;
            }, 100);
          }
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:588", "滚动到底部失败:", error);
          isAutoScrolling.value = false;
        }
      };
      const isCurrentUser = (senderId) => {
        return currentUser.value && senderId === currentUser.value.id;
      };
      const getAvatarUrl = (url) => {
        if (!url)
          return "/static/default-avatar.png";
        if (url.startsWith("http"))
          return url;
        return getFullImageUrl(url, baseUrl);
      };
      const toggleEmojiPicker = () => {
        showEmojiPicker.value = !showEmojiPicker.value;
      };
      const selectEmoji = (emoji) => {
        messageContent.value += emoji;
      };
      const closeEmojiPicker = () => {
        showEmojiPicker.value = false;
      };
      const navigateToSettings = () => {
        if (conversationType.value === "private") {
          uni.navigateTo({
            url: `/pages/friend-setting/friend-setting?id=${targetInfo.id}`
          });
        } else if (conversationType.value === "group") {
          uni.navigateTo({
            url: `/pages/group-setting/group-setting?id=${targetInfo.id}`
          });
        }
      };
      const handleAvatarClick = (senderId) => {
        if (isCurrentUser(senderId)) {
          uni.navigateTo({
            url: "/pages/me/me"
          });
        } else if (conversationType.value === "private") {
          uni.navigateTo({
            url: `/pages/friend-setting/friend-setting?id=${targetInfo.id}`
          });
        } else if (conversationType.value === "group") {
          uni.navigateTo({
            url: `/pages/friend-setting/friend-setting?id=${senderId}`
          });
        }
      };
      const toggleFileOptions = () => {
        showFileOptions.value = !showFileOptions.value;
        if (showFileOptions.value) {
          showEmojiPicker.value = false;
        }
      };
      const triggerFileUpload = () => {
        fileInputRef.value.click();
      };
      const handleFileSelect = (event) => {
      };
      const chooseAndUploadImage = async () => {
        try {
          showFileOptions.value = false;
          uni.showLoading({
            title: "准备上传...",
            mask: true
          });
          uni.chooseImage({
            count: 1,
            sizeType: ["original", "compressed"],
            sourceType: ["album", "camera"],
            success: async (res) => {
              if (!res.tempFilePaths || !res.tempFilePaths.length) {
                uni.hideLoading();
                return;
              }
              const filePath = res.tempFilePaths[0];
              const tempFile = res.tempFiles[0];
              const fileName = (tempFile == null ? void 0 : tempFile.name) || filePath.split("/").pop() || "image.jpg";
              const file = {
                path: filePath,
                name: fileName,
                type: (tempFile == null ? void 0 : tempFile.type) || "image/jpeg",
                size: (tempFile == null ? void 0 : tempFile.size) || 0,
                _isUniAppFile: true
              };
              uploadFile(file);
            },
            fail: (err) => {
              formatAppLog("error", "at pages/chatroom/chatroom.vue:740", "选择图片失败:", err);
              uni.hideLoading();
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:745", "选择图片出错:", error);
          uni.hideLoading();
          uni.showToast({
            title: "选择图片失败",
            icon: "none"
          });
        }
      };
      const chooseAndUploadVideo = async () => {
        try {
          showFileOptions.value = false;
          uni.showLoading({
            title: "准备上传...",
            mask: true
          });
          uni.chooseVideo({
            sourceType: ["album", "camera"],
            compressed: true,
            maxDuration: 60,
            camera: "back",
            success: async (res) => {
              const filePath = res.tempFilePath;
              const fileName = `video_${Date.now()}.mp4`;
              const file = {
                path: filePath,
                name: fileName,
                type: "video/mp4",
                size: res.size || 0,
                _isUniAppFile: true
              };
              uploadFile(file);
            },
            fail: (err) => {
              formatAppLog("error", "at pages/chatroom/chatroom.vue:806", "选择视频失败:", err);
              uni.hideLoading();
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:811", "选择视频出错:", error);
          uni.hideLoading();
          uni.showToast({
            title: "选择视频失败",
            icon: "none"
          });
        }
      };
      const uploadFile = async (file) => {
        if (!checkLoginStatus()) {
          uni.hideLoading();
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          return;
        }
        try {
          isUploading.value = true;
          uploadProgress.value = 0;
          const fileName = file.name;
          const fileType = getFileType(file);
          formatAppLog("log", "at pages/chatroom/chatroom.vue:839", `上传文件类型: ${fileType}, 文件名: ${fileName}`);
          const tempId = "temp-" + Date.now() + "-" + Math.random().toString(36).substr(2, 9);
          const tempMessage = {
            id: tempId,
            senderId: currentUser.value.id,
            receiverId: conversationType.value === "private" ? targetInfo.id : null,
            groupId: conversationType.value === "group" ? targetInfo.id : null,
            content: fileName,
            contentType: fileType,
            sending: true,
            fileUrl: null,
            // 暂时为空，上传成功后会更新
            sentAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          messageList.value.push(tempMessage);
          scrollToBottom();
          const updateProgressInterval = setInterval(() => {
            if (uploadProgress.value < 90) {
              uploadProgress.value += Math.random() * 10;
            }
          }, 300);
          let result;
          try {
            if (conversationType.value === "private") {
              result = await sendPrivateFileMessage(targetInfo.id, file, fileName);
            } else {
              result = await sendGroupFileMessage(targetInfo.id, file, fileName);
            }
            uni.hideLoading();
            clearInterval(updateProgressInterval);
            uploadProgress.value = 100;
            const index = messageList.value.findIndex((msg) => msg.id === tempId);
            if (index !== -1) {
              lastReceivedMessageIds.value.add(result.id);
              messageList.value.splice(index, 1, {
                ...result,
                sending: false
              });
            }
            try {
              if (conversationType.value === "private") {
                await updatePrivateConversation(targetInfo.id, result.id);
              } else {
                await updateGroupConversation(targetInfo.id, result.id);
              }
              formatAppLog("log", "at pages/chatroom/chatroom.vue:900", "文件发送成功，会话更新成功");
            } catch (err) {
              formatAppLog("error", "at pages/chatroom/chatroom.vue:902", "会话更新失败:", err);
            }
            uni.showToast({
              title: "发送成功",
              icon: "success"
            });
          } catch (error) {
            uni.hideLoading();
            clearInterval(updateProgressInterval);
            formatAppLog("error", "at pages/chatroom/chatroom.vue:913", "文件上传失败:", error);
            uni.showToast({
              title: "文件上传失败",
              icon: "none"
            });
            const index = messageList.value.findIndex((msg) => msg.id === tempId);
            if (index !== -1) {
              messageList.value[index].sending = false;
              messageList.value[index].failed = true;
            }
          }
        } catch (error) {
          uni.hideLoading();
          formatAppLog("error", "at pages/chatroom/chatroom.vue:928", "文件处理失败:", error);
          uni.showToast({
            title: "文件处理失败",
            icon: "none"
          });
        } finally {
          isUploading.value = false;
          uploadProgress.value = 0;
          showFileOptions.value = false;
        }
      };
      const getFileType = (file) => {
        const type2 = file.type;
        if (!type2)
          return "file";
        if (type2.startsWith("image/")) {
          return "image";
        } else if (type2.startsWith("audio/")) {
          return "audio";
        } else if (type2.startsWith("video/")) {
          return "video";
        } else {
          return "file";
        }
      };
      const previewFile = (message) => {
        formatAppLog("log", "at pages/chatroom/chatroom.vue:958", "准备预览文件, 消息数据:", message);
        if (!message.fileUrl) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:961", "文件URL不存在:", message);
          uni.showToast({
            title: "文件不存在或正在上传中",
            icon: "none"
          });
          return;
        }
        try {
          const url = message.fileUrl;
          formatAppLog("log", "at pages/chatroom/chatroom.vue:972", "文件预览完整URL:", url);
          if (!url) {
            formatAppLog("error", "at pages/chatroom/chatroom.vue:975", "处理文件URL失败");
            uni.showToast({
              title: "无法预览文件，URL无效",
              icon: "none"
            });
            return;
          }
          if (message.contentType === "image") {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:986", "预览图片:", url);
            uni.previewImage({
              urls: [url],
              current: url,
              success: () => {
                formatAppLog("log", "at pages/chatroom/chatroom.vue:991", "图片预览成功");
              },
              fail: (err) => {
                formatAppLog("error", "at pages/chatroom/chatroom.vue:994", "图片预览失败:", err);
                uni.showToast({
                  title: "图片预览失败，将在浏览器中打开",
                  icon: "none"
                });
                setTimeout(() => {
                  window.open(url, "_blank");
                }, 1500);
              }
            });
          } else if (message.contentType === "video") {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:1008", "预览视频:", url);
            uni.showLoading({
              title: "准备视频..."
            });
            fetch(url, { method: "HEAD" }).then((response) => {
              uni.hideLoading();
              if (response.ok) {
                uni.navigateTo({
                  url: `/pages/media-viewer/media-viewer?type=video&url=${encodeURIComponent(url)}&title=${encodeURIComponent(message.content)}`,
                  fail: (err) => {
                    formatAppLog("error", "at pages/chatroom/chatroom.vue:1021", "打开视频预览页面失败:", err);
                    uni.showToast({
                      title: "使用浏览器打开视频",
                      icon: "none"
                    });
                    setTimeout(() => {
                      window.open(url, "_blank");
                    }, 1e3);
                  }
                });
              } else {
                formatAppLog("error", "at pages/chatroom/chatroom.vue:1033", "视频URL不可访问:", response.status);
                uni.showToast({
                  title: "视频不可访问，将在浏览器中打开",
                  icon: "none"
                });
                setTimeout(() => {
                  window.open(url, "_blank");
                }, 1500);
              }
            }).catch((error) => {
              uni.hideLoading();
              formatAppLog("error", "at pages/chatroom/chatroom.vue:1044", "检查视频URL时出错:", error);
              window.open(url, "_blank");
            });
          } else if (message.contentType === "audio") {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:1050", "预览音频:", url);
            uni.navigateTo({
              url: `/pages/media-viewer/media-viewer?type=audio&url=${encodeURIComponent(url)}&title=${encodeURIComponent(message.content)}`,
              fail: (err) => {
                formatAppLog("error", "at pages/chatroom/chatroom.vue:1054", "打开音频预览页面失败:", err);
                window.open(url, "_blank");
              }
            });
          } else {
            formatAppLog("log", "at pages/chatroom/chatroom.vue:1061", "下载文件:", url);
            uni.showLoading({
              title: "准备下载..."
            });
            try {
              const a = document.createElement("a");
              a.style.display = "none";
              a.href = url;
              a.download = message.content || "文件";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(() => {
                uni.hideLoading();
                uni.showToast({
                  title: "下载已开始",
                  icon: "success"
                });
              }, 500);
            } catch (error) {
              formatAppLog("error", "at pages/chatroom/chatroom.vue:1084", "文件下载失败:", error);
              uni.hideLoading();
              uni.showToast({
                title: "下载失败，正在尝试在浏览器中打开",
                icon: "none"
              });
              setTimeout(() => {
                window.open(url, "_blank");
              }, 1500);
            }
          }
        } catch (error) {
          formatAppLog("error", "at pages/chatroom/chatroom.vue:1098", "处理文件预览时出错:", error);
          uni.showToast({
            title: "文件预览失败，请重试",
            icon: "none"
          });
        }
      };
      const onScroll = (e) => {
        if (e.detail && typeof e.detail.scrollTop !== "undefined") {
          if (!isAutoScrolling.value) {
            scrollTop.value = e.detail.scrollTop;
          }
        }
      };
      vue.onMounted(() => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        const options = page.$page ? page.$page.options : page.options;
        targetId.value = options.targetId || "";
        targetName.value = options.targetName || "聊天";
        avatar.value = decodeURIComponent(options.avatar || "/static/default-avatar.png");
        type.value = options.type || "private";
        conversationType.value = type.value;
        targetInfo.id = targetId.value;
        targetInfo.name = targetName.value;
        targetInfo.avatar = avatar.value;
        formatAppLog("log", "at pages/chatroom/chatroom.vue:1135", "聊天对象信息:", targetInfo);
        lastReceivedMessageIds.value = /* @__PURE__ */ new Set();
        initWebSocket();
        initMessages();
        startRefreshInterval();
        window.addEventListener("keydown", handleKeyDown);
        const checkCacheTimer = setInterval(() => {
          formatAppLog("log", "at pages/chatroom/chatroom.vue:1154", "用户头像缓存内容:", Object.keys(userAvatarCache).length, "个用户");
          if (Object.keys(userAvatarCache).length > 0) {
            formatAppLog(
              "log",
              "at pages/chatroom/chatroom.vue:1156",
              "头像缓存样例:",
              Object.keys(userAvatarCache)[0],
              userAvatarCache[Object.keys(userAvatarCache)[0]]
            );
          }
        }, 5e3);
        window.chatCacheTimer = checkCacheTimer;
        setTimeout(scrollToBottom, 600);
        setTimeout(scrollToBottom, 1e3);
      });
      vue.onUnmounted(() => {
        if (checkLoginStatus()) {
          websocketClient.removeMessageListener(handleWebSocketMessage);
          websocketClient.removeConnectionListener(handleConnectionChange);
        }
        if (refreshIntervalId.value) {
          clearInterval(refreshIntervalId.value);
        }
        if (window.chatCacheTimer) {
          clearInterval(window.chatCacheTimer);
        }
        window.removeEventListener("keydown", handleKeyDown);
      });
      const formatTime2 = (timestamp) => {
        const date = new Date(timestamp);
        const hours = date.getHours().toString().padStart(2, "0");
        const minutes = date.getMinutes().toString().padStart(2, "0");
        return `${hours}:${minutes}`;
      };
      __expose({
        onNavigationBarButtonTap() {
        },
        onShow() {
          if (checkLoginStatus()) {
            initMessages();
            if (!isWebSocketConnected.value) {
              initWebSocket();
            }
            setTimeout(scrollToBottom, 200);
            setTimeout(scrollToBottom, 500);
          }
        },
        onPullDownRefresh() {
          initMessages().then(() => {
            uni.stopPullDownRefresh();
          });
        }
      });
      const __returned__ = { targetId, targetName, avatar, type, conversationType, targetInfo, userStore, currentUser, messageList, lastMessageId, hasMore, isLoading, isLoadingMore, isWebSocketConnected, refreshIntervalId, lastReceivedMessageIds, scrollTop, messageContent, sending, showEmojiPicker, emojis, fileInputRef, showFileOptions, isUploading, uploadProgress, isAutoScrolling, userAvatarCache, fetchUserAvatar, handleBack, checkLoginStatus, markMessagesAsRead, initMessages, handleWebSocketMessage, handleConnectionChange, initWebSocket, loadMoreMessages, startRefreshInterval, sendMessage, resendMessage, handleSend, handleKeyDown, scrollToBottom, isCurrentUser, getAvatarUrl, toggleEmojiPicker, selectEmoji, closeEmojiPicker, navigateToSettings, handleAvatarClick, toggleFileOptions, triggerFileUpload, handleFileSelect, chooseAndUploadImage, chooseAndUploadVideo, uploadFile, getFileType, previewFile, onScroll, formatTime: formatTime2, ref: vue.ref, reactive: vue.reactive, computed: vue.computed, onMounted: vue.onMounted, onUnmounted: vue.onUnmounted, nextTick: vue.nextTick, get useUserStore() {
        return useUserStore;
      }, get getTokenFromStorage() {
        return getTokenFromStorage;
      }, get sendPrivateMessage() {
        return sendPrivateMessage;
      }, get getPrivateMessageHistory() {
        return getPrivateMessageHistory;
      }, get sendGroupMessage() {
        return sendGroupMessage;
      }, get getGroupMessageHistory() {
        return getGroupMessageHistory;
      }, get markPrivateMessagesAsRead() {
        return markPrivateMessagesAsRead;
      }, get markGroupMessagesAsRead() {
        return markGroupMessagesAsRead;
      }, get sendPrivateFileMessage() {
        return sendPrivateFileMessage;
      }, get sendGroupFileMessage() {
        return sendGroupFileMessage;
      }, get updatePrivateConversation() {
        return updatePrivateConversation;
      }, get updateGroupConversation() {
        return updateGroupConversation;
      }, get websocketClient() {
        return websocketClient;
      }, get getFullImageUrl() {
        return getFullImageUrl;
      }, get baseUrl() {
        return baseUrl;
      }, get messageNotification() {
        return messageNotification;
      }, get getUserById() {
        return getUserById;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$8(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", {
      class: "chat-container",
      onClick: $setup.closeEmojiPicker
    }, [
      vue.createCommentVNode(" 顶部导航栏 "),
      vue.createElementVNode("view", { class: "navbar" }, [
        vue.createElementVNode("view", {
          class: "back-btn",
          onClick: $setup.handleBack
        }, [
          vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
        ]),
        vue.createElementVNode(
          "view",
          { class: "title" },
          vue.toDisplayString($setup.targetInfo.name),
          1
          /* TEXT */
        ),
        vue.createElementVNode("view", {
          class: "options-btn",
          onClick: $setup.navigateToSettings
        }, [
          vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
        ])
      ]),
      vue.createCommentVNode(" 消息区域 "),
      vue.createElementVNode("scroll-view", {
        class: "messages-container",
        "scroll-y": "",
        "scroll-top": $setup.scrollTop,
        onScrolltoupper: $setup.loadMoreMessages,
        "upper-threshold": "50",
        onScroll: $setup.onScroll,
        "scroll-with-animation": "",
        "show-scrollbar": "false",
        "scroll-anchoring": "",
        enhanced: "",
        "scroll-into-view": "msg-" + ($setup.messageList.length > 0 ? $setup.messageList[$setup.messageList.length - 1].id : "")
      }, [
        vue.createCommentVNode(" 加载更多提示 "),
        $setup.hasMore ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "load-more"
        }, [
          $setup.isLoadingMore ? (vue.openBlock(), vue.createElementBlock("text", { key: 0 }, "加载中...")) : (vue.openBlock(), vue.createElementBlock("text", {
            key: 1,
            onClick: $setup.loadMoreMessages
          }, "加载更多"))
        ])) : vue.createCommentVNode("v-if", true),
        vue.createCommentVNode(" 消息列表 "),
        vue.createElementVNode("view", { class: "messages" }, [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.messageList, (message, index) => {
              var _a;
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "message-wrapper",
                key: message.id,
                id: `msg-${message.id}`
              }, [
                vue.createElementVNode(
                  "view",
                  {
                    class: vue.normalizeClass(["message", $setup.isCurrentUser(message.senderId) ? "right" : "left"])
                  },
                  [
                    vue.createElementVNode("image", {
                      src: $setup.getAvatarUrl($setup.isCurrentUser(message.senderId) ? (_a = $setup.currentUser) == null ? void 0 : _a.avatarUrl : message.senderAvatar || message.sender && message.sender.avatarUrl),
                      class: "avatar",
                      mode: "aspectFill",
                      onClick: vue.withModifiers(($event) => $setup.handleAvatarClick(message.senderId), ["stop"])
                    }, null, 8, ["src", "onClick"]),
                    vue.createElementVNode("view", { class: "content" }, [
                      $setup.conversationType === "group" && !$setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock(
                        "view",
                        {
                          key: 0,
                          class: "sender-name"
                        },
                        vue.toDisplayString(message.sender ? message.sender.nickname || message.sender.username : "用户"),
                        1
                        /* TEXT */
                      )) : vue.createCommentVNode("v-if", true),
                      vue.createCommentVNode(" 文本消息 "),
                      message.contentType === "text" ? (vue.openBlock(), vue.createElementBlock(
                        "view",
                        {
                          key: 1,
                          class: vue.normalizeClass(["bubble-container", $setup.isCurrentUser(message.senderId) ? "right" : "left"])
                        },
                        [
                          vue.createElementVNode(
                            "view",
                            {
                              class: vue.normalizeClass(["bubble", $setup.isCurrentUser(message.senderId) ? "right" : "left"])
                            },
                            [
                              vue.createElementVNode(
                                "text",
                                { class: "message-text" },
                                vue.toDisplayString(message.content),
                                1
                                /* TEXT */
                              )
                            ],
                            2
                            /* CLASS */
                          ),
                          $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                            key: 0,
                            class: "message-status"
                          }, [
                            message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                              key: 0,
                              class: "status sending"
                            }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                              key: 1,
                              class: "status failed",
                              onClick: vue.withModifiers(($event) => $setup.resendMessage(message, index), ["stop"])
                            }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                              "text",
                              {
                                key: 2,
                                class: "time"
                              },
                              vue.toDisplayString($setup.formatTime(message.sentAt)),
                              1
                              /* TEXT */
                            ))
                          ])) : vue.createCommentVNode("v-if", true)
                        ],
                        2
                        /* CLASS */
                      )) : message.contentType === "image" ? (vue.openBlock(), vue.createElementBlock(
                        vue.Fragment,
                        { key: 2 },
                        [
                          vue.createCommentVNode(" 图片消息 "),
                          vue.createElementVNode("view", {
                            class: "image-message",
                            onClick: ($event) => $setup.previewFile(message)
                          }, [
                            vue.createElementVNode("view", { class: "image-container" }, [
                              message.fileUrl ? (vue.openBlock(), vue.createElementBlock("image", {
                                key: 0,
                                class: vue.normalizeClass(["message-image", { "uploading": message.sending }]),
                                src: message.fileUrl,
                                mode: "widthFix",
                                onError: _cache[0] || (_cache[0] = (e) => {
                                  e.target.classList.add("image-load-error");
                                })
                              }, null, 42, ["src"])) : vue.createCommentVNode("v-if", true),
                              vue.createCommentVNode(" 图片加载失败或未加载时显示的占位 "),
                              !message.fileUrl || message.failed ? (vue.openBlock(), vue.createElementBlock("view", {
                                key: 1,
                                class: "image-placeholder"
                              }, [
                                vue.createElementVNode("text", { class: "fa-icon" }, ""),
                                vue.createElementVNode(
                                  "text",
                                  { class: "placeholder-text" },
                                  "图片" + vue.toDisplayString(message.failed ? "加载失败" : "加载中"),
                                  1
                                  /* TEXT */
                                )
                              ])) : vue.createCommentVNode("v-if", true)
                            ]),
                            message.sending ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 0,
                              class: "upload-progress"
                            }, [
                              vue.createElementVNode("text", null, "上传中...")
                            ])) : vue.createCommentVNode("v-if", true),
                            $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 1,
                              class: "message-status"
                            }, [
                              message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 0,
                                class: "status sending"
                              }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 1,
                                class: "status failed",
                                onClick: vue.withModifiers(($event) => $setup.resendMessage(message, index), ["stop"])
                              }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                                "text",
                                {
                                  key: 2,
                                  class: "time"
                                },
                                vue.toDisplayString($setup.formatTime(message.sentAt)),
                                1
                                /* TEXT */
                              ))
                            ])) : vue.createCommentVNode("v-if", true)
                          ], 8, ["onClick"])
                        ],
                        2112
                        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
                      )) : message.contentType === "video" ? (vue.openBlock(), vue.createElementBlock(
                        vue.Fragment,
                        { key: 3 },
                        [
                          vue.createCommentVNode(" 视频消息 "),
                          vue.createElementVNode("view", {
                            class: "file-message video-message",
                            onClick: ($event) => $setup.previewFile(message)
                          }, [
                            vue.createElementVNode("view", { class: "file-thumbnail" }, [
                              vue.createElementVNode("text", { class: "file-icon" }, ""),
                              vue.createElementVNode(
                                "text",
                                { class: "file-name" },
                                vue.toDisplayString(message.content),
                                1
                                /* TEXT */
                              )
                            ]),
                            message.sending ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 0,
                              class: "upload-progress"
                            }, [
                              vue.createElementVNode("text", null, "上传中...")
                            ])) : vue.createCommentVNode("v-if", true),
                            $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 1,
                              class: "message-status"
                            }, [
                              message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 0,
                                class: "status sending"
                              }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 1,
                                class: "status failed",
                                onClick: ($event) => $setup.resendMessage(message, index)
                              }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                                "text",
                                {
                                  key: 2,
                                  class: "time"
                                },
                                vue.toDisplayString($setup.formatTime(message.sentAt)),
                                1
                                /* TEXT */
                              ))
                            ])) : vue.createCommentVNode("v-if", true)
                          ], 8, ["onClick"])
                        ],
                        2112
                        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
                      )) : message.contentType === "audio" ? (vue.openBlock(), vue.createElementBlock(
                        vue.Fragment,
                        { key: 4 },
                        [
                          vue.createCommentVNode(" 音频消息 "),
                          vue.createElementVNode("view", {
                            class: "file-message audio-message",
                            onClick: ($event) => $setup.previewFile(message)
                          }, [
                            vue.createElementVNode("view", { class: "file-thumbnail" }, [
                              vue.createElementVNode("text", { class: "fa-icon audio-icon" }, ""),
                              vue.createElementVNode("view", { class: "audio-content" }, [
                                vue.createElementVNode(
                                  "text",
                                  { class: "file-name" },
                                  vue.toDisplayString(message.content),
                                  1
                                  /* TEXT */
                                ),
                                vue.createElementVNode("view", { class: "audio-wave" }, [
                                  (vue.openBlock(), vue.createElementBlock(
                                    vue.Fragment,
                                    null,
                                    vue.renderList(4, (i) => {
                                      return vue.createElementVNode("view", {
                                        class: "wave-bar",
                                        key: i
                                      });
                                    }),
                                    64
                                    /* STABLE_FRAGMENT */
                                  ))
                                ])
                              ])
                            ]),
                            message.sending ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 0,
                              class: "upload-progress"
                            }, [
                              vue.createElementVNode("text", null, "上传中...")
                            ])) : vue.createCommentVNode("v-if", true),
                            $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 1,
                              class: "message-status"
                            }, [
                              message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 0,
                                class: "status sending"
                              }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 1,
                                class: "status failed",
                                onClick: vue.withModifiers(($event) => $setup.resendMessage(message, index), ["stop"])
                              }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                                "text",
                                {
                                  key: 2,
                                  class: "time"
                                },
                                vue.toDisplayString($setup.formatTime(message.sentAt)),
                                1
                                /* TEXT */
                              ))
                            ])) : vue.createCommentVNode("v-if", true)
                          ], 8, ["onClick"])
                        ],
                        2112
                        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
                      )) : message.contentType === "file" ? (vue.openBlock(), vue.createElementBlock(
                        vue.Fragment,
                        { key: 5 },
                        [
                          vue.createCommentVNode(" 文件消息 "),
                          vue.createElementVNode("view", {
                            class: "file-message",
                            onClick: ($event) => $setup.previewFile(message)
                          }, [
                            vue.createElementVNode("view", { class: "file-thumbnail" }, [
                              vue.createElementVNode("text", { class: "file-icon" }, ""),
                              vue.createElementVNode(
                                "text",
                                { class: "file-name" },
                                vue.toDisplayString(message.content),
                                1
                                /* TEXT */
                              )
                            ]),
                            message.sending ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 0,
                              class: "upload-progress"
                            }, [
                              vue.createElementVNode("text", null, "上传中...")
                            ])) : vue.createCommentVNode("v-if", true),
                            $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                              key: 1,
                              class: "message-status"
                            }, [
                              message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 0,
                                class: "status sending"
                              }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 1,
                                class: "status failed",
                                onClick: ($event) => $setup.resendMessage(message, index)
                              }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                                "text",
                                {
                                  key: 2,
                                  class: "time"
                                },
                                vue.toDisplayString($setup.formatTime(message.sentAt)),
                                1
                                /* TEXT */
                              ))
                            ])) : vue.createCommentVNode("v-if", true)
                          ], 8, ["onClick"])
                        ],
                        2112
                        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
                      )) : (vue.openBlock(), vue.createElementBlock(
                        vue.Fragment,
                        { key: 6 },
                        [
                          vue.createCommentVNode(" 默认消息 "),
                          vue.createElementVNode(
                            "view",
                            {
                              class: vue.normalizeClass(["bubble-container", $setup.isCurrentUser(message.senderId) ? "right" : "left"])
                            },
                            [
                              vue.createElementVNode(
                                "view",
                                {
                                  class: vue.normalizeClass(["bubble", $setup.isCurrentUser(message.senderId) ? "right" : "left"])
                                },
                                [
                                  vue.createElementVNode(
                                    "text",
                                    { class: "message-text" },
                                    vue.toDisplayString(message.content),
                                    1
                                    /* TEXT */
                                  )
                                ],
                                2
                                /* CLASS */
                              ),
                              $setup.isCurrentUser(message.senderId) ? (vue.openBlock(), vue.createElementBlock("view", {
                                key: 0,
                                class: "message-status"
                              }, [
                                message.sending ? (vue.openBlock(), vue.createElementBlock("text", {
                                  key: 0,
                                  class: "status sending"
                                }, "发送中")) : message.failed ? (vue.openBlock(), vue.createElementBlock("text", {
                                  key: 1,
                                  class: "status failed",
                                  onClick: ($event) => $setup.resendMessage(message, index)
                                }, "发送失败，点击重试", 8, ["onClick"])) : (vue.openBlock(), vue.createElementBlock(
                                  "text",
                                  {
                                    key: 2,
                                    class: "time"
                                  },
                                  vue.toDisplayString($setup.formatTime(message.sentAt)),
                                  1
                                  /* TEXT */
                                ))
                              ])) : vue.createCommentVNode("v-if", true)
                            ],
                            2
                            /* CLASS */
                          )
                        ],
                        2112
                        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
                      ))
                    ])
                  ],
                  2
                  /* CLASS */
                )
              ], 8, ["id"]);
            }),
            128
            /* KEYED_FRAGMENT */
          ))
        ])
      ], 40, ["scroll-top", "scroll-into-view"]),
      vue.createCommentVNode(" 输入区域 "),
      vue.createElementVNode("view", { class: "input-area" }, [
        vue.createCommentVNode('     <button type="button" class="file-btn" @tap.stop="toggleFileOptions">\r\n        <text class="fa-icon">&#xf0c6;</text>\r\n      </button> '),
        vue.withDirectives(vue.createElementVNode("input", {
          type: "text",
          class: "message-input",
          "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.messageContent = $event),
          placeholder: "输入消息...",
          disabled: $setup.sending,
          "confirm-type": "send",
          onConfirm: $setup.handleSend,
          onClick: _cache[2] || (_cache[2] = vue.withModifiers(() => {
          }, ["stop"]))
        }, null, 40, ["disabled"]), [
          [vue.vModelText, $setup.messageContent]
        ]),
        vue.createElementVNode("button", {
          type: "button",
          class: "emoji-btn",
          onClick: vue.withModifiers($setup.toggleEmojiPicker, ["stop"])
        }, [
          vue.createElementVNode("text", { class: "fa-icon" }, "")
        ]),
        vue.createElementVNode("button", {
          type: "button",
          class: "send-btn",
          onClick: $setup.handleSend,
          disabled: !$setup.messageContent.trim() || $setup.sending
        }, " 发送 ", 8, ["disabled"])
      ]),
      vue.createCommentVNode(" 表情包选择器 "),
      $setup.showEmojiPicker ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "emoji-picker",
        onClick: _cache[3] || (_cache[3] = vue.withModifiers(() => {
        }, ["stop"]))
      }, [
        vue.createElementVNode("view", { class: "emoji-grid" }, [
          (vue.openBlock(true), vue.createElementBlock(
            vue.Fragment,
            null,
            vue.renderList($setup.emojis, (emoji, index) => {
              return vue.openBlock(), vue.createElementBlock("view", {
                class: "emoji-item",
                key: index,
                onClick: ($event) => $setup.selectEmoji(emoji)
              }, vue.toDisplayString(emoji), 9, ["onClick"]);
            }),
            128
            /* KEYED_FRAGMENT */
          ))
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 文件选项面板 "),
      $setup.showFileOptions ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 1,
        class: "file-options",
        onClick: _cache[4] || (_cache[4] = vue.withModifiers(() => {
        }, ["stop"]))
      }, [
        vue.createElementVNode("view", { class: "file-option-title" }, "选择文件类型"),
        vue.createElementVNode("view", { class: "file-options-grid" }, [
          vue.createElementVNode("view", {
            class: "file-option-item",
            onClick: $setup.chooseAndUploadImage
          }, [
            vue.createElementVNode("text", { class: "file-option-icon fa-icon" }, ""),
            vue.createElementVNode("text", { class: "file-option-label" }, "图片")
          ]),
          vue.createElementVNode("view", {
            class: "file-option-item",
            onClick: $setup.chooseAndUploadVideo
          }, [
            vue.createElementVNode("text", { class: "file-option-icon fa-icon" }, ""),
            vue.createElementVNode("text", { class: "file-option-label" }, "视频")
          ])
        ])
      ])) : vue.createCommentVNode("v-if", true),
      vue.createCommentVNode(" 隐藏的文件输入 (仅在H5环境下使用) "),
      vue.createCommentVNode(" 上传进度条 "),
      $setup.isUploading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 2,
        class: "upload-progress-bar"
      }, [
        vue.createElementVNode(
          "view",
          {
            class: "progress-inner",
            style: vue.normalizeStyle({ width: $setup.uploadProgress + "%" })
          },
          null,
          4
          /* STYLE */
        ),
        vue.createElementVNode(
          "text",
          { class: "progress-text" },
          "上传中 " + vue.toDisplayString($setup.uploadProgress) + "%",
          1
          /* TEXT */
        )
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesChatroomChatroom = /* @__PURE__ */ _export_sfc(_sfc_main$8, [["render", _sfc_render$8], ["__scopeId", "data-v-410a3d35"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/chatroom/chatroom.vue"]]);
  const _imports_0 = "/static/icons/empty-search.png";
  const _imports_1 = "/static/icons/search-tip.png";
  const _sfc_main$7 = {
    __name: "add-contact",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const isLoading = vue.ref(false);
      const keyword = vue.ref("");
      const searchResults = vue.ref([]);
      const showNoResults = vue.ref(false);
      const selectedUser = vue.ref(null);
      const showRequestModal = vue.ref(false);
      const requestMessage = vue.ref("");
      const handleSearch = async () => {
        if (!keyword.value.trim()) {
          uni.showToast({
            title: "请输入搜索关键词",
            icon: "none"
          });
          return;
        }
        try {
          isLoading.value = true;
          showNoResults.value = false;
          const result = await searchUsers(keyword.value);
          searchResults.value = result || [];
          showNoResults.value = searchResults.value.length === 0;
          formatAppLog("log", "at pages/add-contact/add-contact.vue:34", "搜索结果", searchResults.value);
        } catch (error) {
          formatAppLog("error", "at pages/add-contact/add-contact.vue:36", "搜索用户失败:", error);
          uni.showToast({
            title: "搜索失败，请稍后重试",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const openRequestModal = (user) => {
        selectedUser.value = user;
        requestMessage.value = `你好，我是${userStore.nickname || userStore.username}，请求添加您为好友。`;
        showRequestModal.value = true;
      };
      const closeRequestModal = () => {
        showRequestModal.value = false;
        selectedUser.value = null;
        requestMessage.value = "";
      };
      const sendRequest = async () => {
        if (!selectedUser.value)
          return;
        try {
          formatAppLog("log", "at pages/add-contact/add-contact.vue:65", "发送好友请求给:", selectedUser.value.id, "类型:", typeof selectedUser.value.id);
          const result = await sendFriendRequest(selectedUser.value.id, requestMessage.value);
          uni.showToast({
            title: "好友请求已发送",
            icon: "success"
          });
          const index = searchResults.value.findIndex(
            (user) => (
              // 使用JSON.stringify比较ID，避免精度问题导致的不匹配
              JSON.stringify(user.id) === JSON.stringify(selectedUser.value.id)
            )
          );
          if (index !== -1) {
            searchResults.value[index].requestSent = true;
          }
          closeRequestModal();
          formatAppLog("log", "at pages/add-contact/add-contact.vue:87", "发送好友请求成功", result);
        } catch (error) {
          formatAppLog("error", "at pages/add-contact/add-contact.vue:89", "发送好友请求失败:", error);
          if (error.code === 409) {
            uni.showToast({
              title: "已经是好友或请求已发送",
              icon: "none"
            });
            closeRequestModal();
          } else {
            uni.showToast({
              title: "请求发送失败，请稍后重试",
              icon: "none"
            });
          }
        }
      };
      const __returned__ = { userStore, isLoading, keyword, searchResults, showNoResults, selectedUser, showRequestModal, requestMessage, handleSearch, openRequestModal, closeRequestModal, sendRequest, ref: vue.ref, reactive: vue.reactive, get useUserStore() {
        return useUserStore;
      }, get searchUsers() {
        return searchUsers;
      }, get sendFriendRequest() {
        return sendFriendRequest;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$7(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b, _c;
    return vue.openBlock(), vue.createElementBlock("view", { class: "add-contact-container" }, [
      vue.createCommentVNode(" 页面标题 "),
      vue.createElementVNode("view", { class: "page-header" }, [
        vue.createElementVNode("text", { class: "title" }, "添加好友")
      ]),
      vue.createCommentVNode(" 搜索栏 "),
      vue.createElementVNode("view", { class: "search-bar" }, [
        vue.withDirectives(vue.createElementVNode(
          "input",
          {
            class: "search-input",
            "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.keyword = $event),
            type: "text",
            placeholder: "输入邮箱/用户名搜索",
            onConfirm: $setup.handleSearch
          },
          null,
          544
          /* NEED_HYDRATION, NEED_PATCH */
        ), [
          [vue.vModelText, $setup.keyword]
        ]),
        vue.createElementVNode("button", {
          class: "search-btn",
          onClick: $setup.handleSearch,
          disabled: $setup.isLoading
        }, vue.toDisplayString($setup.isLoading ? "搜索中..." : "搜索"), 9, ["disabled"])
      ]),
      vue.createCommentVNode(" 搜索结果列表 "),
      $setup.searchResults.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "search-results"
      }, [
        (vue.openBlock(true), vue.createElementBlock(
          vue.Fragment,
          null,
          vue.renderList($setup.searchResults, (user, index) => {
            return vue.openBlock(), vue.createElementBlock("view", {
              class: "user-item",
              key: index
            }, [
              vue.createElementVNode("image", {
                class: "avatar",
                src: user.avatarUrl || "/static/default-avatar.png",
                mode: "aspectFill"
              }, null, 8, ["src"]),
              vue.createElementVNode("view", { class: "user-info" }, [
                vue.createElementVNode(
                  "text",
                  { class: "nickname" },
                  vue.toDisplayString(user.nickname || user.username || "未设置昵称"),
                  1
                  /* TEXT */
                ),
                user.username ? (vue.openBlock(), vue.createElementBlock(
                  "text",
                  {
                    key: 0,
                    class: "username"
                  },
                  "@" + vue.toDisplayString(user.username),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true),
                vue.createElementVNode(
                  "text",
                  { class: "signature" },
                  vue.toDisplayString(user.signature || "暂无签名"),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode("button", {
                class: vue.normalizeClass(["add-btn", { "sent": user.isFriend || user.requestSent }]),
                disabled: user.isFriend || user.requestSent,
                onClick: () => user.isFriend || user.requestSent ? null : $setup.openRequestModal(user)
              }, vue.toDisplayString(user.isFriend ? "已是好友" : user.requestSent ? "已发送" : "添加"), 11, ["disabled", "onClick"])
            ]);
          }),
          128
          /* KEYED_FRAGMENT */
        ))
      ])) : $setup.showNoResults ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 无搜索结果 "),
          vue.createElementVNode("view", { class: "no-results" }, [
            vue.createElementVNode("image", {
              class: "empty-icon",
              src: _imports_0,
              mode: "aspectFit"
            }),
            vue.createElementVNode("text", null, "未找到相关用户")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 搜索提示 "),
          vue.createElementVNode("view", { class: "search-tip" }, [
            vue.createElementVNode("image", {
              class: "tip-icon",
              src: _imports_1,
              mode: "aspectFit"
            }),
            vue.createElementVNode("text", null, "请输入用户邮箱或用户名搜索"),
            vue.createElementVNode("text", { class: "sub-tip" }, "添加好友后可以开始聊天")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )),
      vue.createCommentVNode(" 好友请求模态框 "),
      $setup.showRequestModal ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 3,
        class: "modal-overlay",
        onClick: $setup.closeRequestModal
      })) : vue.createCommentVNode("v-if", true),
      $setup.showRequestModal ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 4,
        class: "request-modal"
      }, [
        vue.createElementVNode("view", { class: "modal-header" }, [
          vue.createElementVNode("text", { class: "modal-title" }, "发送好友请求"),
          vue.createElementVNode("text", {
            class: "close-btn",
            onClick: $setup.closeRequestModal
          }, "×")
        ]),
        vue.createElementVNode("view", { class: "modal-body" }, [
          vue.createElementVNode("view", { class: "user-preview" }, [
            vue.createElementVNode("image", {
              class: "preview-avatar",
              src: ((_a = $setup.selectedUser) == null ? void 0 : _a.avatarUrl) || "/static/default-avatar.png",
              mode: "aspectFill"
            }, null, 8, ["src"]),
            vue.createElementVNode(
              "text",
              { class: "preview-name" },
              vue.toDisplayString(((_b = $setup.selectedUser) == null ? void 0 : _b.nickname) || ((_c = $setup.selectedUser) == null ? void 0 : _c.username) || "未设置昵称"),
              1
              /* TEXT */
            )
          ]),
          vue.createElementVNode("view", { class: "message-hint" }, [
            vue.createElementVNode("text", null, "发送验证消息，让对方了解你的身份")
          ]),
          vue.withDirectives(vue.createElementVNode(
            "textarea",
            {
              class: "message-input",
              "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.requestMessage = $event),
              placeholder: "请输入验证消息",
              maxlength: "50"
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.requestMessage]
          ]),
          vue.createElementVNode(
            "text",
            {
              class: vue.normalizeClass(["char-count", { "limit-reached": $setup.requestMessage.length >= 50 }])
            },
            vue.toDisplayString($setup.requestMessage.length) + "/50",
            3
            /* TEXT, CLASS */
          )
        ]),
        vue.createElementVNode("view", { class: "modal-footer" }, [
          vue.createElementVNode("button", {
            class: "cancel-btn",
            onClick: $setup.closeRequestModal
          }, "取消"),
          vue.createElementVNode("button", {
            class: "confirm-btn",
            onClick: $setup.sendRequest
          }, "发送")
        ])
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesAddContactAddContact = /* @__PURE__ */ _export_sfc(_sfc_main$7, [["render", _sfc_render$7], ["__scopeId", "data-v-3b089f3f"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/add-contact/add-contact.vue"]]);
  const _sfc_main$6 = {
    __name: "friend-setting",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const isLoading = vue.ref(true);
      const friend = vue.ref({});
      const showEditNoteModal = vue.ref(false);
      const friendNote = vue.ref("");
      const friendId = vue.ref("");
      const getFriendDetail = async () => {
        try {
          isLoading.value = true;
          const result = await getUserById(friendId.value);
          friend.value = result || {};
          if (friend.value.note) {
            friendNote.value = friend.value.note;
          }
          formatAppLog("log", "at pages/friend-setting/friend-setting.vue:32", "获取好友详情成功", friend.value);
        } catch (error) {
          formatAppLog("error", "at pages/friend-setting/friend-setting.vue:34", "获取好友详情失败:", error);
          uni.showToast({
            title: "获取好友信息失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const startChat = () => {
        const preciseId = JSON.stringify(friend.value.id).replace(/^"|"$/g, "");
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${preciseId}&targetName=${friend.value.nickname || friend.value.username}&avatar=${encodeURIComponent(friend.value.avatarUrl || "/static/default-avatar.png")}&type=private`
        });
      };
      const deleteFriend2 = () => {
        uni.showModal({
          title: "删除好友",
          content: `确定删除好友"${friend.value.nickname || friend.value.username}"吗？`,
          success: async (res) => {
            if (res.confirm) {
              try {
                await updateFriendshipStatus(friend.value.id, "deleted");
                uni.showToast({
                  title: "删除成功",
                  icon: "success"
                });
                setTimeout(() => {
                  uni.navigateBack();
                }, 1500);
              } catch (error) {
                formatAppLog("error", "at pages/friend-setting/friend-setting.vue:74", "删除好友失败:", error);
                uni.showToast({
                  title: "删除失败，请稍后重试",
                  icon: "none"
                });
              }
            }
          }
        });
      };
      const toggleBlock = async () => {
        try {
          const newStatus = friend.value.friendshipStatus === "blocked" ? "normal" : "blocked";
          const result = await updateFriendshipStatus(friend.value.id, newStatus);
          friend.value.friendshipStatus = newStatus;
          uni.showToast({
            title: newStatus === "blocked" ? "已屏蔽该好友" : "已取消屏蔽",
            icon: "success"
          });
          formatAppLog("log", "at pages/friend-setting/friend-setting.vue:100", "更新好友状态成功", result);
        } catch (error) {
          formatAppLog("error", "at pages/friend-setting/friend-setting.vue:102", "更新好友状态失败:", error);
          uni.showToast({
            title: "操作失败，请稍后重试",
            icon: "none"
          });
        }
      };
      const openEditNoteModal = () => {
        friendNote.value = friend.value.note || "";
        showEditNoteModal.value = true;
      };
      const closeEditNoteModal = () => {
        showEditNoteModal.value = false;
      };
      const saveNote = async () => {
        try {
          await updateFriendNote(friend.value.id, friendNote.value);
          friend.value.note = friendNote.value;
          uni.showToast({
            title: "备注已保存",
            icon: "success"
          });
          closeEditNoteModal();
        } catch (error) {
          formatAppLog("error", "at pages/friend-setting/friend-setting.vue:137", "保存备注失败:", error);
          uni.showToast({
            title: "保存失败，请稍后重试",
            icon: "none"
          });
        }
      };
      vue.onMounted(() => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        const options = page.$page ? page.$page.options : page.options;
        friendId.value = options.id || "";
        formatAppLog("log", "at pages/friend-setting/friend-setting.vue:153", "好友设置页面参数:", options);
        if (friendId.value) {
          getFriendDetail();
        } else {
          isLoading.value = false;
          uni.showToast({
            title: "好友ID不存在",
            icon: "none"
          });
        }
      });
      const __returned__ = { userStore, isLoading, friend, showEditNoteModal, friendNote, friendId, getFriendDetail, startChat, deleteFriend: deleteFriend2, toggleBlock, openEditNoteModal, closeEditNoteModal, saveNote, ref: vue.ref, onMounted: vue.onMounted, get useUserStore() {
        return useUserStore;
      }, get getUserById() {
        return getUserById;
      }, get updateFriendshipStatus() {
        return updateFriendshipStatus;
      }, get updateFriendNote() {
        return updateFriendNote;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$6(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "friend-setting-container" }, [
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", null, "加载中...")
      ])) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 好友详情 "),
          vue.createElementVNode("view", { class: "friend-detail" }, [
            vue.createCommentVNode(" 基本信息 "),
            vue.createElementVNode("view", { class: "user-info-card" }, [
              vue.createElementVNode("image", {
                class: "avatar",
                src: $setup.friend.avatarUrl || "/static/default-avatar.png",
                mode: "aspectFill"
              }, null, 8, ["src"]),
              vue.createElementVNode("view", { class: "info" }, [
                vue.createElementVNode("view", { class: "name-section" }, [
                  vue.createElementVNode(
                    "text",
                    { class: "nickname" },
                    vue.toDisplayString($setup.friend.nickname || $setup.friend.username || "未设置昵称"),
                    1
                    /* TEXT */
                  ),
                  vue.createElementVNode("view", {
                    class: "edit-note",
                    onClick: $setup.openEditNoteModal
                  }, [
                    vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
                  ])
                ]),
                $setup.friend.note ? (vue.openBlock(), vue.createElementBlock(
                  "text",
                  {
                    key: 0,
                    class: "note"
                  },
                  "备注: " + vue.toDisplayString($setup.friend.note),
                  1
                  /* TEXT */
                )) : vue.createCommentVNode("v-if", true),
                vue.createElementVNode(
                  "text",
                  { class: "username" },
                  "账号: " + vue.toDisplayString($setup.friend.username || "未设置"),
                  1
                  /* TEXT */
                )
              ])
            ]),
            vue.createCommentVNode(" 个性签名 "),
            vue.createElementVNode("view", { class: "info-card" }, [
              vue.createElementVNode("text", { class: "label" }, "个性签名"),
              vue.createElementVNode(
                "text",
                { class: "content" },
                vue.toDisplayString($setup.friend.signature || "这个人很懒，什么都没写~"),
                1
                /* TEXT */
              )
            ]),
            vue.createCommentVNode(" 好友状态 "),
            $setup.friend.friendshipStatus ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "info-card"
            }, [
              vue.createElementVNode("text", { class: "label" }, "好友状态"),
              vue.createElementVNode(
                "view",
                {
                  class: vue.normalizeClass(["status-badge", $setup.friend.friendshipStatus])
                },
                vue.toDisplayString($setup.friend.friendshipStatus === "normal" ? "正常" : $setup.friend.friendshipStatus === "blocked" ? "已屏蔽" : "未知"),
                3
                /* TEXT, CLASS */
              )
            ])) : vue.createCommentVNode("v-if", true),
            vue.createCommentVNode(" 操作按钮 "),
            vue.createElementVNode("view", { class: "action-card" }, [
              vue.createElementVNode("button", {
                class: "action-btn primary",
                onClick: $setup.startChat
              }, [
                vue.createElementVNode("text", { class: "btn-icon fa-icon" }, ""),
                vue.createElementVNode("text", null, "发送消息")
              ]),
              vue.createElementVNode("button", {
                class: "action-btn",
                onClick: $setup.toggleBlock
              }, [
                vue.createElementVNode(
                  "text",
                  { class: "btn-icon fa-icon" },
                  vue.toDisplayString($setup.friend.friendshipStatus === "blocked" ? "" : ""),
                  1
                  /* TEXT */
                ),
                vue.createElementVNode(
                  "text",
                  null,
                  vue.toDisplayString($setup.friend.friendshipStatus === "blocked" ? "取消屏蔽" : "屏蔽好友"),
                  1
                  /* TEXT */
                )
              ]),
              vue.createElementVNode("button", {
                class: "action-btn danger",
                onClick: $setup.deleteFriend
              }, [
                vue.createElementVNode("text", { class: "btn-icon fa-icon" }, ""),
                vue.createElementVNode("text", null, "删除好友")
              ])
            ])
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )),
      vue.createCommentVNode(" 备注编辑模态框 "),
      $setup.showEditNoteModal ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 2,
        class: "modal-overlay",
        onClick: $setup.closeEditNoteModal
      })) : vue.createCommentVNode("v-if", true),
      $setup.showEditNoteModal ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 3,
        class: "edit-modal"
      }, [
        vue.createElementVNode("view", { class: "modal-header" }, [
          vue.createElementVNode("text", { class: "modal-title" }, "设置备注"),
          vue.createElementVNode("text", {
            class: "close-btn fa-icon",
            onClick: $setup.closeEditNoteModal
          }, "")
        ]),
        vue.createElementVNode("view", { class: "modal-body" }, [
          vue.withDirectives(vue.createElementVNode(
            "input",
            {
              class: "note-input",
              "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.friendNote = $event),
              placeholder: "请输入好友备注",
              maxlength: "20"
            },
            null,
            512
            /* NEED_PATCH */
          ), [
            [vue.vModelText, $setup.friendNote]
          ]),
          vue.createElementVNode("text", { class: "input-tip" }, "备注仅自己可见，最多20个字符")
        ]),
        vue.createElementVNode("view", { class: "modal-footer" }, [
          vue.createElementVNode("button", {
            class: "cancel-btn",
            onClick: $setup.closeEditNoteModal
          }, "取消"),
          vue.createElementVNode("button", {
            class: "confirm-btn",
            onClick: $setup.saveNote
          }, "保存")
        ])
      ])) : vue.createCommentVNode("v-if", true)
    ]);
  }
  const PagesFriendSettingFriendSetting = /* @__PURE__ */ _export_sfc(_sfc_main$6, [["render", _sfc_render$6], ["__scopeId", "data-v-0fbfa364"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/friend-setting/friend-setting.vue"]]);
  const _sfc_main$5 = {
    __name: "create-group",
    setup(__props, { expose: __expose }) {
      __expose();
      const userStore = useUserStore();
      const submitLoading = vue.ref(false);
      const createdGroupId = vue.ref("");
      const groupForm = vue.reactive({
        name: "",
        description: "",
        avatarUrl: ""
      });
      const contacts = vue.ref([]);
      const selectedMembers = vue.ref([]);
      const searchKeyword = vue.ref("");
      const filteredContacts = vue.computed(() => {
        if (!searchKeyword.value) {
          return contacts.value;
        }
        const keyword = searchKeyword.value.toLowerCase();
        return contacts.value.filter((contact) => {
          const nickname = (contact.nickname || "").toLowerCase();
          const username = (contact.username || "").toLowerCase();
          return nickname.includes(keyword) || username.includes(keyword);
        });
      });
      const isSelected = (id) => {
        return selectedMembers.value.some((member) => member.id === id);
      };
      const loadContacts = async () => {
        try {
          const result = await getFriendList();
          contacts.value = result || [];
        } catch (error) {
          formatAppLog("error", "at pages/group/create-group.vue:162", "获取联系人列表失败:", error);
          uni.showToast({
            title: "获取联系人失败",
            icon: "none"
          });
        }
      };
      const searchContacts = () => {
      };
      const addMember = (contact) => {
        if (!isSelected(contact.id)) {
          selectedMembers.value.push(contact);
        }
      };
      const removeMember = (index) => {
        selectedMembers.value.splice(index, 1);
      };
      const handleAvatarSuccess = (url) => {
        groupForm.avatarUrl = url;
      };
      const createGroup$1 = async () => {
        if (!groupForm.name) {
          uni.showToast({
            title: "请输入群组名称",
            icon: "none"
          });
          return;
        }
        try {
          submitLoading.value = true;
          const memberIds = selectedMembers.value.map((member) => member.id);
          const result = await createGroup(
            groupForm.name,
            groupForm.description,
            memberIds
          );
          createdGroupId.value = result.id;
          uni.showToast({
            title: "创建群聊成功",
            icon: "success"
          });
          setTimeout(() => {
            uni.redirectTo({
              url: `/pages/chatroom/chatroom?targetId=${createdGroupId.value}&targetName=${groupForm.name}&type=group`
            });
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/group/create-group.vue:231", "创建群组失败:", error);
          uni.showToast({
            title: "创建失败，请稍后重试",
            icon: "none"
          });
        } finally {
          submitLoading.value = false;
        }
      };
      const goBack = () => {
        uni.navigateBack();
      };
      vue.onMounted(() => {
        loadContacts();
      });
      const __returned__ = { userStore, submitLoading, createdGroupId, groupForm, contacts, selectedMembers, searchKeyword, filteredContacts, isSelected, loadContacts, searchContacts, addMember, removeMember, handleAvatarSuccess, createGroup: createGroup$1, goBack, ref: vue.ref, reactive: vue.reactive, computed: vue.computed, onMounted: vue.onMounted, get useUserStore() {
        return useUserStore;
      }, get createGroupApi() {
        return createGroup;
      }, get getFriendList() {
        return getFriendList;
      }, AvatarUploader };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$5(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "create-group-container" }, [
      vue.createCommentVNode(" 头部 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", {
          class: "back-btn",
          onClick: $setup.goBack
        }, [
          vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
        ]),
        vue.createElementVNode("view", { class: "title" }, "创建群聊"),
        vue.createElementVNode("button", {
          class: "create-btn",
          disabled: $setup.submitLoading || !$setup.groupForm.name,
          onClick: $setup.createGroup
        }, vue.toDisplayString($setup.submitLoading ? "创建中..." : "创建"), 9, ["disabled"])
      ]),
      vue.createCommentVNode(" 创建表单 "),
      vue.createElementVNode("view", { class: "form-container" }, [
        vue.createCommentVNode(" 群头像 "),
        vue.createElementVNode("view", { class: "avatar-section" }, [
          vue.createCommentVNode(" 使用AvatarUploader组件 "),
          vue.createVNode($setup["AvatarUploader"], {
            type: "group",
            hint: "点击设置群头像(可选)",
            onSuccess: $setup.handleAvatarSuccess
          })
        ]),
        vue.createCommentVNode(" 表单内容 "),
        vue.createElementVNode("view", { class: "form-section" }, [
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label required" }, "群聊名称"),
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "text",
                class: "form-input",
                placeholder: "请输入群聊名称",
                "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.groupForm.name = $event),
                maxlength: "20"
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.groupForm.name]
            ])
          ]),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("text", { class: "form-label" }, "群聊简介"),
            vue.withDirectives(vue.createElementVNode(
              "textarea",
              {
                class: "form-textarea",
                placeholder: "介绍一下这个群聊吧",
                "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.groupForm.description = $event),
                maxlength: "100"
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.groupForm.description]
            ])
          ]),
          vue.createCommentVNode(" 成员选择 "),
          vue.createElementVNode("view", { class: "form-group" }, [
            vue.createElementVNode("view", { class: "member-header" }, [
              vue.createElementVNode("text", { class: "form-label" }, "添加群成员"),
              vue.createElementVNode(
                "text",
                { class: "select-count" },
                "已选 " + vue.toDisplayString($setup.selectedMembers.length) + " 人",
                1
                /* TEXT */
              )
            ]),
            vue.createCommentVNode(" 搜索框 "),
            vue.createElementVNode("view", { class: "search-box" }, [
              vue.withDirectives(vue.createElementVNode(
                "input",
                {
                  type: "text",
                  class: "search-input",
                  placeholder: "搜索联系人",
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.searchKeyword = $event),
                  onInput: $setup.searchContacts
                },
                null,
                544
                /* NEED_HYDRATION, NEED_PATCH */
              ), [
                [vue.vModelText, $setup.searchKeyword]
              ]),
              vue.createElementVNode("text", { class: "fa-icon search-icon" }, "")
            ]),
            vue.createCommentVNode(" 已选成员展示 "),
            $setup.selectedMembers.length > 0 ? (vue.openBlock(), vue.createElementBlock("view", {
              key: 0,
              class: "selected-members"
            }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.selectedMembers, (member, index) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "member-item",
                    key: member.id
                  }, [
                    vue.createElementVNode("image", {
                      class: "member-avatar",
                      src: member.avatarUrl || "/static/default-avatar.png",
                      mode: "aspectFill"
                    }, null, 8, ["src"]),
                    vue.createElementVNode(
                      "text",
                      { class: "member-name" },
                      vue.toDisplayString(member.nickname || member.username),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode("text", {
                      class: "remove-icon fa-icon",
                      onClick: ($event) => $setup.removeMember(index)
                    }, "", 8, ["onClick"])
                  ]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])) : vue.createCommentVNode("v-if", true),
            vue.createCommentVNode(" 联系人列表 "),
            vue.createElementVNode("view", { class: "contact-list" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.filteredContacts, (contact) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "contact-item",
                    key: contact.id,
                    onClick: ($event) => $setup.addMember(contact)
                  }, [
                    vue.createElementVNode("image", {
                      class: "contact-avatar",
                      src: contact.avatarUrl || "/static/default-avatar.png",
                      mode: "aspectFill"
                    }, null, 8, ["src"]),
                    vue.createElementVNode("view", { class: "contact-info" }, [
                      vue.createElementVNode(
                        "text",
                        { class: "contact-name" },
                        vue.toDisplayString(contact.nickname || contact.username),
                        1
                        /* TEXT */
                      ),
                      $setup.isSelected(contact.id) ? (vue.openBlock(), vue.createElementBlock("text", {
                        key: 0,
                        class: "contact-status"
                      }, "已选")) : vue.createCommentVNode("v-if", true)
                    ])
                  ], 8, ["onClick"]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ])
        ])
      ])
    ]);
  }
  const PagesGroupCreateGroup = /* @__PURE__ */ _export_sfc(_sfc_main$5, [["render", _sfc_render$5], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/group/create-group.vue"]]);
  const _sfc_main$4 = {
    __name: "edit-group",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const groupId = vue.ref("");
      const isLoading = vue.ref(true);
      const submitLoading = vue.ref(false);
      const groupForm = vue.ref({
        name: "",
        description: "",
        avatarUrl: ""
      });
      const getGroupInfo = async () => {
        try {
          isLoading.value = true;
          const result = await getGroupById(groupId.value);
          groupForm.value = {
            name: result.name || "",
            description: result.description || "",
            avatarUrl: result.avatarUrl || ""
          };
          formatAppLog("log", "at pages/group/edit-group.vue:32", "获取群组信息成功", result);
        } catch (error) {
          formatAppLog("error", "at pages/group/edit-group.vue:34", "获取群组信息失败:", error);
          uni.showToast({
            title: "获取群组信息失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const saveGroupInfo = async () => {
        if (!groupForm.value.name) {
          uni.showToast({
            title: "请输入群组名称",
            icon: "none"
          });
          return;
        }
        try {
          submitLoading.value = true;
          await updateGroup(groupId.value, groupForm.value);
          uni.showToast({
            title: "保存成功",
            icon: "success"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/group/edit-group.vue:71", "保存群组信息失败:", error);
          uni.showToast({
            title: "保存失败，请稍后重试",
            icon: "none"
          });
        } finally {
          submitLoading.value = false;
        }
      };
      const handleAvatarSuccess = (url) => {
        groupForm.value.avatarUrl = url;
      };
      const cancelEdit = () => {
        uni.navigateBack();
      };
      vue.onMounted(() => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        const options = page.$page ? page.$page.options : page.options;
        groupId.value = options.id || "";
        formatAppLog("log", "at pages/group/edit-group.vue:100", "编辑群聊页面参数:", options);
        if (groupId.value) {
          getGroupInfo();
        } else {
          uni.showToast({
            title: "群组ID不存在",
            icon: "none"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        }
      });
      __expose({
        onShow() {
          if (groupId.value) {
            getGroupInfo();
          }
        }
      });
      const __returned__ = { userStore, groupId, isLoading, submitLoading, groupForm, getGroupInfo, saveGroupInfo, handleAvatarSuccess, cancelEdit, ref: vue.ref, onMounted: vue.onMounted, get useUserStore() {
        return useUserStore;
      }, get getGroupById() {
        return getGroupById;
      }, get updateGroup() {
        return updateGroup;
      }, AvatarUploader };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$4(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "edit-group-container" }, [
      vue.createCommentVNode(" 头部 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", {
          class: "back-btn",
          onClick: $setup.cancelEdit
        }, [
          vue.createElementVNode("text", { class: "iconfont" }, "←")
        ]),
        vue.createElementVNode("view", { class: "title" }, "编辑群聊"),
        vue.createElementVNode("button", {
          class: "save-btn",
          disabled: $setup.submitLoading || !$setup.groupForm.name,
          onClick: $setup.saveGroupInfo
        }, vue.toDisplayString($setup.submitLoading ? "保存中..." : "保存"), 9, ["disabled"])
      ]),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", null, "加载中...")
      ])) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 编辑表单 "),
          vue.createElementVNode("view", { class: "form-container" }, [
            vue.createCommentVNode(" 群头像 "),
            vue.createElementVNode("view", { class: "avatar-section" }, [
              vue.createCommentVNode(" 使用AvatarUploader组件 "),
              vue.createVNode($setup["AvatarUploader"], {
                type: "group",
                groupId: $setup.groupId,
                currentAvatarUrl: $setup.groupForm.avatarUrl,
                hint: "点击更换群头像",
                onSuccess: $setup.handleAvatarSuccess
              }, null, 8, ["groupId", "currentAvatarUrl"])
            ]),
            vue.createCommentVNode(" 表单内容 "),
            vue.createElementVNode("view", { class: "form-section" }, [
              vue.createElementVNode("view", { class: "form-group" }, [
                vue.createElementVNode("text", { class: "form-label" }, "群聊名称"),
                vue.withDirectives(vue.createElementVNode(
                  "input",
                  {
                    type: "text",
                    class: "form-input",
                    placeholder: "请输入群聊名称",
                    "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => $setup.groupForm.name = $event),
                    maxlength: "20"
                  },
                  null,
                  512
                  /* NEED_PATCH */
                ), [
                  [vue.vModelText, $setup.groupForm.name]
                ])
              ]),
              vue.createElementVNode("view", { class: "form-group" }, [
                vue.createElementVNode("text", { class: "form-label" }, "群聊简介"),
                vue.withDirectives(vue.createElementVNode(
                  "textarea",
                  {
                    class: "form-textarea",
                    placeholder: "介绍一下这个群聊吧",
                    "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => $setup.groupForm.description = $event),
                    maxlength: "100"
                  },
                  null,
                  512
                  /* NEED_PATCH */
                ), [
                  [vue.vModelText, $setup.groupForm.description]
                ])
              ])
            ])
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      ))
    ]);
  }
  const PagesGroupEditGroup = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["render", _sfc_render$4], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/group/edit-group.vue"]]);
  const _sfc_main$3 = {
    __name: "add-members",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const groupId = vue.ref("");
      const isLoading = vue.ref(true);
      const submitLoading = vue.ref(false);
      const friendList = vue.ref([]);
      const groupMembers = vue.ref([]);
      const selectedFriends = vue.ref([]);
      const getData = async () => {
        try {
          isLoading.value = true;
          const members = await getGroupMembers(groupId.value);
          groupMembers.value = members || [];
          const friends = await getFriendList();
          friendList.value = friends || [];
          formatAppLog("log", "at pages/group/add-members.vue:28", "获取群成员列表成功", groupMembers.value);
          formatAppLog("log", "at pages/group/add-members.vue:29", "获取好友列表成功", friendList.value);
        } catch (error) {
          formatAppLog("error", "at pages/group/add-members.vue:31", "获取数据失败:", error);
          uni.showToast({
            title: "获取数据失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const availableFriends = vue.computed(() => {
        const memberIds = groupMembers.value.map((member) => member.userId);
        return friendList.value.filter((friend) => !memberIds.includes(friend.id));
      });
      const toggleFriendSelection = (friend) => {
        const index = selectedFriends.value.findIndex((f) => f.id === friend.id);
        if (index > -1) {
          selectedFriends.value.splice(index, 1);
        } else {
          selectedFriends.value.push(friend);
        }
      };
      const addMembers = async () => {
        if (selectedFriends.value.length === 0) {
          uni.showToast({
            title: "请至少选择一个好友",
            icon: "none"
          });
          return;
        }
        try {
          submitLoading.value = true;
          const memberIds = selectedFriends.value.map((friend) => {
            return JSON.stringify(friend.id).replace(/^"|"$/g, "");
          });
          formatAppLog("log", "at pages/group/add-members.vue:81", "准备添加成员，成员ID:", memberIds);
          await addGroupMembers(groupId.value, memberIds);
          uni.showToast({
            title: "添加成功",
            icon: "success"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/group/add-members.vue:96", "添加群成员失败:", error);
          uni.showToast({
            title: "添加失败，请稍后重试",
            icon: "none"
          });
        } finally {
          submitLoading.value = false;
        }
      };
      const cancelAdd = () => {
        uni.navigateBack();
      };
      vue.onMounted(() => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        const options = page.$page ? page.$page.options : page.options;
        groupId.value = options.id || "";
        formatAppLog("log", "at pages/group/add-members.vue:119", "添加群成员页面参数:", options);
        if (groupId.value) {
          getData();
        } else {
          uni.showToast({
            title: "群组ID不存在",
            icon: "none"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        }
      });
      __expose({
        onShow() {
          if (groupId.value) {
            getData();
          }
        }
      });
      const __returned__ = { userStore, groupId, isLoading, submitLoading, friendList, groupMembers, selectedFriends, getData, availableFriends, toggleFriendSelection, addMembers, cancelAdd, ref: vue.ref, onMounted: vue.onMounted, computed: vue.computed, get useUserStore() {
        return useUserStore;
      }, get getFriendList() {
        return getFriendList;
      }, get getGroupMembers() {
        return getGroupMembers;
      }, get addGroupMembers() {
        return addGroupMembers;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$3(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "add-members-container" }, [
      vue.createCommentVNode(" 头部 "),
      vue.createElementVNode("view", { class: "header page-header-safe-area" }, [
        vue.createElementVNode("view", {
          class: "back-btn",
          onClick: $setup.cancelAdd
        }, [
          vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
        ]),
        vue.createElementVNode("view", { class: "title" }, "添加群成员"),
        vue.createElementVNode("button", {
          class: "create-btn",
          disabled: $setup.submitLoading || $setup.selectedFriends.length === 0,
          onClick: $setup.addMembers
        }, vue.toDisplayString($setup.submitLoading ? "添加中..." : "添加"), 9, ["disabled"])
      ]),
      vue.createCommentVNode(" 已选择的好友数量 "),
      vue.createElementVNode(
        "view",
        { class: "selected-count" },
        " 已选择 " + vue.toDisplayString($setup.selectedFriends.length) + " 人 ",
        1
        /* TEXT */
      ),
      vue.createCommentVNode(" 加载中 "),
      $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
        key: 0,
        class: "loading-container"
      }, [
        vue.createElementVNode("text", null, "加载中...")
      ])) : $setup.availableFriends.length === 0 ? (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 1 },
        [
          vue.createCommentVNode(" 好友列表为空 "),
          vue.createElementVNode("view", { class: "empty-container" }, [
            vue.createElementVNode("text", { class: "empty-text" }, "没有可添加的好友"),
            vue.createElementVNode("button", {
              class: "add-friend-btn",
              onClick: _cache[0] || (_cache[0] = () => _ctx.uni.navigateTo({ url: "/pages/add-contact/add-contact" }))
            }, " 添加好友 ")
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )) : (vue.openBlock(), vue.createElementBlock(
        vue.Fragment,
        { key: 2 },
        [
          vue.createCommentVNode(" 好友列表 "),
          vue.createElementVNode("scroll-view", {
            "scroll-y": "",
            class: "friend-list"
          }, [
            (vue.openBlock(true), vue.createElementBlock(
              vue.Fragment,
              null,
              vue.renderList($setup.availableFriends, (friend) => {
                return vue.openBlock(), vue.createElementBlock("view", {
                  class: "friend-item",
                  key: friend.id,
                  onClick: ($event) => $setup.toggleFriendSelection(friend)
                }, [
                  vue.createElementVNode("view", { class: "friend-info" }, [
                    vue.createElementVNode("image", {
                      class: "avatar",
                      src: friend.avatarUrl || "/static/default-avatar.png",
                      mode: "aspectFill"
                    }, null, 8, ["src"]),
                    vue.createElementVNode(
                      "text",
                      { class: "name" },
                      vue.toDisplayString(friend.nickname || friend.username),
                      1
                      /* TEXT */
                    )
                  ]),
                  vue.createElementVNode(
                    "view",
                    {
                      class: vue.normalizeClass(["checkbox", { selected: $setup.selectedFriends.findIndex((f) => f.id === friend.id) > -1 }])
                    },
                    [
                      $setup.selectedFriends.findIndex((f) => f.id === friend.id) > -1 ? (vue.openBlock(), vue.createElementBlock("text", {
                        key: 0,
                        class: "checkmark fa-icon"
                      }, "")) : vue.createCommentVNode("v-if", true)
                    ],
                    2
                    /* CLASS */
                  )
                ], 8, ["onClick"]);
              }),
              128
              /* KEYED_FRAGMENT */
            ))
          ])
        ],
        2112
        /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
      )),
      vue.createCommentVNode(" 底部安全区域填充 "),
      vue.createElementVNode("view", { class: "safe-area-bottom" })
    ]);
  }
  const PagesGroupAddMembers = /* @__PURE__ */ _export_sfc(_sfc_main$3, [["render", _sfc_render$3], ["__scopeId", "data-v-1f700550"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/group/add-members.vue"]]);
  const _sfc_main$2 = {
    __name: "join-group",
    setup(__props, { expose: __expose }) {
      __expose();
      const activeTab = vue.ref("id");
      const groupId = vue.ref("");
      const keyword = vue.ref("");
      const isLoading = vue.ref(false);
      const joinLoading = vue.ref(false);
      const searchResult = vue.ref(null);
      const groupList = vue.ref([]);
      const searchDone = vue.ref(false);
      const handleSearchById = async () => {
        if (!groupId.value.trim()) {
          uni.showToast({
            title: "请输入群ID",
            icon: "none"
          });
          return;
        }
        try {
          isLoading.value = true;
          searchResult.value = null;
          searchDone.value = false;
          const result = await searchGroupById(groupId.value.trim());
          searchResult.value = result;
          searchDone.value = true;
        } catch (error) {
          formatAppLog("error", "at pages/group/join-group.vue:180", "搜索群组失败:", error);
          searchDone.value = true;
          if (error.code === 403) {
            uni.showToast({
              title: "您没有权限查看该群组",
              icon: "none"
            });
          } else if (error.code === 404 || error.message.includes("未找到可加入的群组")) {
            uni.showToast({
              title: "未找到可加入的群组",
              icon: "none"
            });
          } else {
            uni.showToast({
              title: "搜索失败，请稍后重试",
              icon: "none"
            });
          }
        } finally {
          isLoading.value = false;
        }
      };
      const handleSearchByKeyword = async () => {
        if (!keyword.value.trim()) {
          uni.showToast({
            title: "请输入搜索关键词",
            icon: "none"
          });
          return;
        }
        try {
          isLoading.value = true;
          groupList.value = [];
          searchDone.value = false;
          formatAppLog("log", "at pages/group/join-group.vue:220", "开始搜索群组，关键词:", keyword.value.trim());
          const results = await searchPublicGroups(keyword.value.trim());
          formatAppLog("log", "at pages/group/join-group.vue:224", "搜索结果:", results);
          groupList.value = results || [];
          searchDone.value = true;
        } catch (error) {
          formatAppLog("error", "at pages/group/join-group.vue:229", "搜索群组失败:", error);
          formatAppLog("error", "at pages/group/join-group.vue:230", "错误详情:", JSON.stringify(error));
          searchDone.value = true;
          uni.showToast({
            title: error.message || "搜索失败，请稍后重试",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const handleJoin = async (group) => {
        if (!group || !group.id)
          return;
        try {
          joinLoading.value = true;
          await addGroupMembers(group.id, []);
          uni.showToast({
            title: "已成功加入群聊",
            icon: "success"
          });
          setTimeout(() => {
            uni.navigateTo({
              url: `/pages/chatroom/chatroom?targetId=${group.id}&targetName=${group.name}&type=group`
            });
          }, 1500);
        } catch (error) {
          formatAppLog("error", "at pages/group/join-group.vue:267", "加入群聊失败:", error);
          if (error.code === 403) {
            uni.showToast({
              title: "您没有权限加入该群组",
              icon: "none"
            });
          } else if (error.code === 409) {
            uni.showToast({
              title: "您已经是该群组成员",
              icon: "none"
            });
            setTimeout(() => {
              uni.navigateTo({
                url: `/pages/chatroom/chatroom?targetId=${group.id}&targetName=${group.name}&type=group`
              });
            }, 1500);
          } else {
            uni.showToast({
              title: "加入失败，请稍后重试",
              icon: "none"
            });
          }
        } finally {
          joinLoading.value = false;
        }
      };
      const truncateDesc = (desc) => {
        if (!desc)
          return "暂无群介绍";
        return desc.length > 20 ? `${desc.substring(0, 20)}...` : desc;
      };
      const goBack = () => {
        uni.navigateBack();
      };
      const __returned__ = { activeTab, groupId, keyword, isLoading, joinLoading, searchResult, groupList, searchDone, handleSearchById, handleSearchByKeyword, handleJoin, truncateDesc, goBack, ref: vue.ref, get getGroupById() {
        return getGroupById;
      }, get searchGroupById() {
        return searchGroupById;
      }, get searchPublicGroups() {
        return searchPublicGroups;
      }, get addGroupMembers() {
        return addGroupMembers;
      } };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$2(_ctx, _cache, $props, $setup, $data, $options) {
    return vue.openBlock(), vue.createElementBlock("view", { class: "join-group-container" }, [
      vue.createCommentVNode(" 头部 "),
      vue.createElementVNode("view", { class: "header" }, [
        vue.createElementVNode("view", {
          class: "back-btn",
          onClick: $setup.goBack
        }, [
          vue.createElementVNode("text", { class: "iconfont fa-icon" }, "")
        ]),
        vue.createElementVNode("view", { class: "title" }, "加入群聊")
      ]),
      vue.createCommentVNode(" 搜索表单 "),
      vue.createElementVNode("view", { class: "form-container" }, [
        vue.createElementVNode("view", { class: "search-tabs" }, [
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["tab-item", { "active": $setup.activeTab === "id" }]),
              onClick: _cache[0] || (_cache[0] = ($event) => $setup.activeTab = "id")
            },
            " 按群ID搜索 ",
            2
            /* CLASS */
          ),
          vue.createElementVNode(
            "view",
            {
              class: vue.normalizeClass(["tab-item", { "active": $setup.activeTab === "keyword" }]),
              onClick: _cache[1] || (_cache[1] = ($event) => $setup.activeTab = "keyword")
            },
            " 按名称搜索 ",
            2
            /* CLASS */
          )
        ]),
        vue.createCommentVNode(" 按ID搜索 "),
        $setup.activeTab === "id" ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 0,
          class: "search-section"
        }, [
          vue.createElementVNode("view", { class: "search-box" }, [
            vue.withDirectives(vue.createElementVNode(
              "input",
              {
                type: "text",
                class: "search-input",
                placeholder: "请输入群ID加入群聊",
                "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => $setup.groupId = $event),
                maxlength: "30"
              },
              null,
              512
              /* NEED_PATCH */
            ), [
              [vue.vModelText, $setup.groupId]
            ]),
            vue.createElementVNode("button", {
              class: "search-btn",
              disabled: $setup.isLoading || !$setup.groupId,
              onClick: $setup.handleSearchById
            }, vue.toDisplayString($setup.isLoading ? "搜索中..." : "搜索"), 9, ["disabled"])
          ]),
          vue.createElementVNode("text", { class: "search-tip" }, "输入完整的群ID可以找到并加入群聊")
        ])) : (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 1 },
          [
            vue.createCommentVNode(" 按关键词搜索 "),
            vue.createElementVNode("view", { class: "search-section" }, [
              vue.createElementVNode("view", { class: "search-box" }, [
                vue.withDirectives(vue.createElementVNode(
                  "input",
                  {
                    type: "text",
                    class: "search-input",
                    placeholder: "输入群名称关键词搜索",
                    "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => $setup.keyword = $event),
                    maxlength: "30"
                  },
                  null,
                  512
                  /* NEED_PATCH */
                ), [
                  [vue.vModelText, $setup.keyword]
                ]),
                vue.createElementVNode("button", {
                  class: "search-btn",
                  disabled: $setup.isLoading || !$setup.keyword,
                  onClick: $setup.handleSearchByKeyword
                }, vue.toDisplayString($setup.isLoading ? "搜索中..." : "搜索"), 9, ["disabled"])
              ]),
              vue.createElementVNode("text", { class: "search-tip" }, "输入群名称关键词，搜索可加入的群聊")
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )),
        vue.createCommentVNode(" 单个搜索结果 "),
        $setup.activeTab === "id" && $setup.searchResult ? (vue.openBlock(), vue.createElementBlock("view", {
          key: 2,
          class: "result-section"
        }, [
          vue.createElementVNode("view", { class: "group-card" }, [
            vue.createElementVNode("image", {
              class: "group-avatar",
              src: $setup.searchResult.avatarUrl || "/static/default-group-avatar.png",
              mode: "aspectFill"
            }, null, 8, ["src"]),
            vue.createElementVNode("view", { class: "group-info" }, [
              vue.createElementVNode(
                "text",
                { class: "group-name" },
                vue.toDisplayString($setup.searchResult.name),
                1
                /* TEXT */
              ),
              vue.createElementVNode(
                "text",
                { class: "group-id" },
                "群ID: " + vue.toDisplayString($setup.searchResult.id),
                1
                /* TEXT */
              ),
              vue.createElementVNode(
                "text",
                { class: "group-description" },
                vue.toDisplayString($setup.searchResult.description || "暂无群介绍"),
                1
                /* TEXT */
              )
            ]),
            vue.createElementVNode("button", {
              class: "join-btn",
              disabled: $setup.joinLoading,
              onClick: _cache[4] || (_cache[4] = () => $setup.handleJoin($setup.searchResult))
            }, vue.toDisplayString($setup.joinLoading ? "加入中..." : "加入群聊"), 9, ["disabled"])
          ])
        ])) : $setup.activeTab === "keyword" && $setup.groupList.length > 0 ? (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 3 },
          [
            vue.createCommentVNode(" 搜索结果列表 "),
            vue.createElementVNode("view", { class: "result-list" }, [
              (vue.openBlock(true), vue.createElementBlock(
                vue.Fragment,
                null,
                vue.renderList($setup.groupList, (group, index) => {
                  return vue.openBlock(), vue.createElementBlock("view", {
                    class: "group-item",
                    key: index
                  }, [
                    vue.createElementVNode("view", { class: "group-item-left" }, [
                      vue.createElementVNode("image", {
                        class: "group-item-avatar",
                        src: group.avatarUrl || "/static/default-group-avatar.png",
                        mode: "aspectFill"
                      }, null, 8, ["src"]),
                      vue.createElementVNode("view", { class: "group-item-info" }, [
                        vue.createElementVNode(
                          "text",
                          { class: "group-item-name" },
                          vue.toDisplayString(group.name),
                          1
                          /* TEXT */
                        ),
                        vue.createElementVNode(
                          "text",
                          { class: "group-item-id" },
                          "群ID: " + vue.toDisplayString(group.id),
                          1
                          /* TEXT */
                        ),
                        vue.createElementVNode(
                          "text",
                          { class: "group-item-desc" },
                          vue.toDisplayString($setup.truncateDesc(group.description)),
                          1
                          /* TEXT */
                        )
                      ])
                    ]),
                    vue.createElementVNode("button", {
                      class: "group-item-btn",
                      disabled: $setup.joinLoading,
                      onClick: () => $setup.handleJoin(group)
                    }, " 加入 ", 8, ["disabled", "onClick"])
                  ]);
                }),
                128
                /* KEYED_FRAGMENT */
              ))
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : $setup.searchDone && !$setup.searchResult && $setup.activeTab === "id" ? (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 4 },
          [
            vue.createCommentVNode(" 无搜索结果 "),
            vue.createElementVNode("view", { class: "no-result" }, [
              vue.createElementVNode("image", {
                class: "empty-icon",
                src: _imports_0,
                mode: "aspectFit"
              }),
              vue.createElementVNode("text", null, "未找到该群聊"),
              vue.createElementVNode("text", { class: "sub-tip" }, "请检查群ID是否正确")
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : $setup.searchDone && $setup.groupList.length === 0 && $setup.activeTab === "keyword" ? (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 5 },
          [
            vue.createCommentVNode(" 无搜索结果 - 关键词搜索 "),
            vue.createElementVNode("view", { class: "no-result" }, [
              vue.createElementVNode("image", {
                class: "empty-icon",
                src: _imports_0,
                mode: "aspectFit"
              }),
              vue.createElementVNode("text", null, "未找到匹配的群聊"),
              vue.createElementVNode("text", { class: "sub-tip" }, "请尝试其他关键词或者直接用群ID搜索")
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : !$setup.searchDone ? (vue.openBlock(), vue.createElementBlock(
          vue.Fragment,
          { key: 6 },
          [
            vue.createCommentVNode(" 搜索提示 "),
            vue.createElementVNode("view", { class: "search-placeholder" }, [
              vue.createElementVNode("image", {
                class: "tip-icon",
                src: _imports_1,
                mode: "aspectFit"
              }),
              vue.createElementVNode(
                "text",
                null,
                vue.toDisplayString($setup.activeTab === "id" ? "输入群ID搜索并加入群聊" : "输入群名称关键词搜索群聊"),
                1
                /* TEXT */
              )
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : vue.createCommentVNode("v-if", true)
      ])
    ]);
  }
  const PagesGroupJoinGroup = /* @__PURE__ */ _export_sfc(_sfc_main$2, [["render", _sfc_render$2], ["__scopeId", "data-v-6a9b5067"], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/group/join-group.vue"]]);
  const _sfc_main$1 = {
    __name: "group-setting",
    setup(__props, { expose: __expose }) {
      const userStore = useUserStore();
      const groupId = vue.ref("");
      const isLoading = vue.ref(true);
      const isSubmitting = vue.ref(false);
      const groupInfo = vue.ref(null);
      const groupMembers = vue.ref([]);
      const showMemberActionMenu = vue.ref(false);
      const currentMember = vue.ref(null);
      const memberActionMenuItems = vue.ref([]);
      const menuTriggerRect = vue.ref({});
      const isOwner = vue.computed(() => {
        const currentUserId = userStore.userInfo.id;
        const member = groupMembers.value.find((m) => m.id === currentUserId || m.userId === currentUserId);
        return member && member.role === "owner";
      });
      const isAdmin = vue.computed(() => {
        const currentUserId = userStore.userInfo.id;
        const member = groupMembers.value.find((m) => m.id === currentUserId || m.userId === currentUserId);
        return member && (member.role === "admin" || member.role === "owner");
      });
      const getGroupInfo = async () => {
        try {
          isLoading.value = true;
          const info = await getGroupById(groupId.value);
          groupInfo.value = info;
          const members = await getGroupMembersWithRoles(groupId.value);
          groupMembers.value = members || [];
          formatAppLog("log", "at pages/group-setting/group-setting.vue:42", "获取群聊信息成功", groupInfo.value);
          formatAppLog("log", "at pages/group-setting/group-setting.vue:43", "获取群聊成员成功", groupMembers.value);
        } catch (error) {
          formatAppLog("error", "at pages/group-setting/group-setting.vue:45", "获取群聊信息失败:", error);
          uni.showToast({
            title: "获取群聊信息失败",
            icon: "none"
          });
        } finally {
          isLoading.value = false;
        }
      };
      const handleToggleAdmin = async (member, isAdmin2) => {
        try {
          isSubmitting.value = true;
          const actionText = isAdmin2 ? "设为管理员" : "取消管理员";
          uni.showModal({
            title: `确认${actionText}`,
            content: `确定要将"${member.nickname || member.username}"${actionText}吗？`,
            success: async (res) => {
              if (res.confirm) {
                try {
                  await setGroupMemberRole(groupId.value, member.userId || member.id, isAdmin2);
                  uni.showToast({
                    title: `${actionText}成功`,
                    icon: "success"
                  });
                  getGroupInfo();
                } catch (error) {
                  formatAppLog("error", "at pages/group-setting/group-setting.vue:79", `${actionText}失败:`, error);
                  uni.showToast({
                    title: `${actionText}失败: ${error.message || "未知错误"}`,
                    icon: "none"
                  });
                } finally {
                  isSubmitting.value = false;
                }
              } else {
                isSubmitting.value = false;
              }
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/group-setting/group-setting.vue:93", "操作失败:", error);
          uni.showToast({
            title: "操作失败",
            icon: "none"
          });
          isSubmitting.value = false;
        }
      };
      const handleQuitGroup = async () => {
        uni.showModal({
          title: "确认退出",
          content: "确定要退出该群聊吗？",
          success: async (res) => {
            if (res.confirm) {
              try {
                isSubmitting.value = true;
                await quitGroup(groupId.value);
                uni.showToast({
                  title: "已退出群聊",
                  icon: "success"
                });
                setTimeout(() => {
                  uni.navigateBack();
                }, 1500);
              } catch (error) {
                formatAppLog("error", "at pages/group-setting/group-setting.vue:124", "退出群聊失败:", error);
                uni.showToast({
                  title: "退出群聊失败",
                  icon: "none"
                });
              } finally {
                isSubmitting.value = false;
              }
            }
          }
        });
      };
      const handleDeleteGroup = async () => {
        uni.showModal({
          title: "确认解散",
          content: "确定要解散该群聊吗？此操作不可撤销",
          success: async (res) => {
            if (res.confirm) {
              try {
                isSubmitting.value = true;
                await deleteGroup(groupId.value);
                uni.showToast({
                  title: "已解散群聊",
                  icon: "success"
                });
                setTimeout(() => {
                  uni.navigateBack();
                }, 1500);
              } catch (error) {
                formatAppLog("error", "at pages/group-setting/group-setting.vue:159", "解散群聊失败:", error);
                uni.showToast({
                  title: "解散群聊失败",
                  icon: "none"
                });
              } finally {
                isSubmitting.value = false;
              }
            }
          }
        });
      };
      const handleEditGroup = () => {
        uni.navigateTo({
          url: `/pages/group/edit-group?id=${groupId.value}`
        });
      };
      const handleAddMembers = () => {
        uni.navigateTo({
          url: `/pages/group/add-members?id=${groupId.value}`
        });
      };
      const handleRemoveMember = async (memberId) => {
        uni.showModal({
          title: "确认移除",
          content: "确定要移除该成员吗？",
          success: async (res) => {
            if (res.confirm) {
              try {
                isSubmitting.value = true;
                await removeGroupMember(groupId.value, memberId);
                uni.showToast({
                  title: "已移除成员",
                  icon: "success"
                });
                getGroupInfo();
              } catch (error) {
                formatAppLog("error", "at pages/group-setting/group-setting.vue:206", "移除群成员失败:", error);
                uni.showToast({
                  title: "移除群成员失败",
                  icon: "none"
                });
              } finally {
                isSubmitting.value = false;
              }
            }
          }
        });
      };
      const handleTransferOwnership = async (member) => {
        try {
          isSubmitting.value = true;
          uni.showModal({
            title: "转让群主",
            content: `确定要将群主转让给"${member.nickname || member.username}"吗？转让后您将变成管理员`,
            success: async (res) => {
              if (res.confirm) {
                try {
                  await transferGroupOwnership(groupId.value, member.userId || member.id);
                  uni.showToast({
                    title: "群主转让成功",
                    icon: "success"
                  });
                  getGroupInfo();
                } catch (error) {
                  formatAppLog("error", "at pages/group-setting/group-setting.vue:241", "群主转让失败:", error);
                  uni.showToast({
                    title: `转让失败: ${error.message || "未知错误"}`,
                    icon: "none"
                  });
                } finally {
                  isSubmitting.value = false;
                }
              } else {
                isSubmitting.value = false;
              }
            }
          });
        } catch (error) {
          formatAppLog("error", "at pages/group-setting/group-setting.vue:255", "转让操作失败:", error);
          uni.showToast({
            title: "操作失败",
            icon: "none"
          });
          isSubmitting.value = false;
        }
      };
      const navigateToChatroom = () => {
        uni.navigateTo({
          url: `/pages/chatroom/chatroom?targetId=${groupId.value}&targetName=${groupInfo.value.name}&avatar=${encodeURIComponent(groupInfo.value.avatarUrl || "/static/default-group.png")}&type=group`
        });
      };
      const showMemberActions = (member, event) => {
        currentMember.value = member;
        memberActionMenuItems.value = [];
        const isCurrentUser = member.userId === userStore.userInfo.id;
        if (!isCurrentUser) {
          if (isOwner.value) {
            memberActionMenuItems.value.push({
              id: "transfer-owner",
              text: "转让群主",
              icon: "&#xf132;"
            });
            if (member.role !== "owner") {
              memberActionMenuItems.value.push({
                id: "toggle-admin",
                text: member.role === "admin" ? "取消管理员" : "设为管理员",
                icon: "&#xf0ae;"
              });
            }
          }
          if (isOwner.value || isAdmin.value && member.role !== "admin" && member.role !== "owner") {
            memberActionMenuItems.value.push({
              id: "remove-member",
              text: "移除成员",
              icon: "&#xf00d;"
            });
          }
        }
        if (memberActionMenuItems.value.length > 0) {
          showMemberActionMenu.value = true;
        }
      };
      const handleMemberActionSelect = (item) => {
        if (!currentMember.value)
          return;
        switch (item.id) {
          case "transfer-owner":
            handleTransferOwnership(currentMember.value);
            break;
          case "toggle-admin":
            handleToggleAdmin(currentMember.value, currentMember.value.role !== "admin");
            break;
          case "remove-member":
            handleRemoveMember(currentMember.value.userId || currentMember.value.id);
            break;
        }
        showMemberActionMenu.value = false;
      };
      vue.onMounted(() => {
        const pages = getCurrentPages();
        const page = pages[pages.length - 1];
        const options = page.$page ? page.$page.options : page.options;
        groupId.value = options.id || "";
        formatAppLog("log", "at pages/group-setting/group-setting.vue:343", "群聊设置页面参数:", options);
        if (groupId.value) {
          getGroupInfo();
        } else {
          uni.showToast({
            title: "群组ID不存在",
            icon: "none"
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        }
      });
      __expose({
        onShow() {
          if (groupId.value) {
            getGroupInfo();
          }
        }
      });
      const __returned__ = { userStore, groupId, isLoading, isSubmitting, groupInfo, groupMembers, showMemberActionMenu, currentMember, memberActionMenuItems, menuTriggerRect, isOwner, isAdmin, getGroupInfo, handleToggleAdmin, handleQuitGroup, handleDeleteGroup, handleEditGroup, handleAddMembers, handleRemoveMember, handleTransferOwnership, navigateToChatroom, showMemberActions, handleMemberActionSelect, ref: vue.ref, onMounted: vue.onMounted, computed: vue.computed, get useUserStore() {
        return useUserStore;
      }, get getGroupById() {
        return getGroupById;
      }, get getGroupMembersWithRoles() {
        return getGroupMembersWithRoles;
      }, get quitGroup() {
        return quitGroup;
      }, get updateGroup() {
        return updateGroup;
      }, get addGroupMembers() {
        return addGroupMembers;
      }, get removeGroupMember() {
        return removeGroupMember;
      }, get deleteGroup() {
        return deleteGroup;
      }, get setGroupMemberRole() {
        return setGroupMemberRole;
      }, get transferGroupOwnership() {
        return transferGroupOwnership;
      }, get getFriendList() {
        return getFriendList;
      }, ActionMenu };
      Object.defineProperty(__returned__, "__isScriptSetup", { enumerable: false, value: true });
      return __returned__;
    }
  };
  function _sfc_render$1(_ctx, _cache, $props, $setup, $data, $options) {
    var _a, _b, _c, _d, _e;
    return vue.openBlock(), vue.createElementBlock(
      vue.Fragment,
      null,
      [
        vue.createElementVNode("view", { class: "group-setting-container" }, [
          vue.createCommentVNode(" 加载中 "),
          $setup.isLoading ? (vue.openBlock(), vue.createElementBlock("view", {
            key: 0,
            class: "loading-container"
          }, [
            vue.createElementVNode("text", null, "加载中...")
          ])) : (vue.openBlock(), vue.createElementBlock(
            vue.Fragment,
            { key: 1 },
            [
              vue.createCommentVNode(" 群聊信息 "),
              vue.createElementVNode("view", { class: "content" }, [
                vue.createCommentVNode(" 群聊基本信息 "),
                vue.createElementVNode("view", { class: "group-card" }, [
                  vue.createElementVNode("image", {
                    class: "group-avatar",
                    src: ((_a = $setup.groupInfo) == null ? void 0 : _a.avatarUrl) || "/static/default-group.png",
                    mode: "aspectFill"
                  }, null, 8, ["src"]),
                  vue.createElementVNode("view", { class: "group-info" }, [
                    vue.createElementVNode(
                      "text",
                      { class: "group-name" },
                      vue.toDisplayString((_b = $setup.groupInfo) == null ? void 0 : _b.name),
                      1
                      /* TEXT */
                    ),
                    vue.createElementVNode(
                      "text",
                      { class: "group-id" },
                      "群ID: " + vue.toDisplayString((_c = $setup.groupInfo) == null ? void 0 : _c.id),
                      1
                      /* TEXT */
                    ),
                    ((_d = $setup.groupInfo) == null ? void 0 : _d.description) ? (vue.openBlock(), vue.createElementBlock(
                      "text",
                      {
                        key: 0,
                        class: "group-desc"
                      },
                      vue.toDisplayString((_e = $setup.groupInfo) == null ? void 0 : _e.description),
                      1
                      /* TEXT */
                    )) : vue.createCommentVNode("v-if", true)
                  ]),
                  vue.createElementVNode("button", {
                    class: "chat-btn",
                    onClick: $setup.navigateToChatroom
                  }, "发消息")
                ]),
                vue.createCommentVNode(" 群聊成员 "),
                vue.createElementVNode("view", { class: "member-section" }, [
                  vue.createElementVNode("view", { class: "section-header" }, [
                    vue.createElementVNode(
                      "text",
                      { class: "section-title" },
                      "群成员 (" + vue.toDisplayString($setup.groupMembers.length) + ")",
                      1
                      /* TEXT */
                    ),
                    $setup.isAdmin ? (vue.openBlock(), vue.createElementBlock("button", {
                      key: 0,
                      class: "add-btn",
                      onClick: $setup.handleAddMembers
                    }, "添加")) : vue.createCommentVNode("v-if", true)
                  ]),
                  vue.createElementVNode("view", { class: "member-list" }, [
                    (vue.openBlock(true), vue.createElementBlock(
                      vue.Fragment,
                      null,
                      vue.renderList($setup.groupMembers, (member) => {
                        return vue.openBlock(), vue.createElementBlock("view", {
                          class: "member-item",
                          key: member.id
                        }, [
                          vue.createElementVNode("view", { class: "member-info" }, [
                            vue.createElementVNode("image", {
                              class: "avatar",
                              src: member.avatarUrl || "/static/default-avatar.png",
                              mode: "aspectFill"
                            }, null, 8, ["src"]),
                            vue.createElementVNode("view", { class: "details" }, [
                              vue.createElementVNode(
                                "text",
                                { class: "name" },
                                vue.toDisplayString(member.nickname || member.username),
                                1
                                /* TEXT */
                              ),
                              member.role === "owner" ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 0,
                                class: "role"
                              }, "群主")) : member.role === "admin" ? (vue.openBlock(), vue.createElementBlock("text", {
                                key: 1,
                                class: "role"
                              }, "管理员")) : (vue.openBlock(), vue.createElementBlock("text", {
                                key: 2,
                                class: "role"
                              }, "成员"))
                            ])
                          ]),
                          vue.createElementVNode("view", { class: "member-actions" }, [
                            vue.createCommentVNode(" 成员操作按钮 "),
                            ($setup.isOwner || $setup.isAdmin && member.role !== "admin" && member.role !== "owner") && member.userId !== $setup.userStore.userInfo.id ? (vue.openBlock(), vue.createElementBlock("button", {
                              key: 0,
                              class: "action-icon-btn",
                              onClick: ($event) => $setup.showMemberActions(member, $event)
                            }, [
                              vue.createElementVNode("text", { class: "fa-icon" }, "")
                            ], 8, ["onClick"])) : vue.createCommentVNode("v-if", true)
                          ])
                        ]);
                      }),
                      128
                      /* KEYED_FRAGMENT */
                    ))
                  ])
                ]),
                vue.createCommentVNode(" 管理操作 "),
                vue.createElementVNode("view", { class: "action-section" }, [
                  $setup.isOwner ? (vue.openBlock(), vue.createElementBlock("button", {
                    key: 0,
                    class: "action-btn edit",
                    onClick: $setup.handleEditGroup
                  }, " 编辑群聊信息 ")) : vue.createCommentVNode("v-if", true),
                  !$setup.isOwner ? (vue.openBlock(), vue.createElementBlock("button", {
                    key: 1,
                    class: "action-btn quit",
                    disabled: $setup.isSubmitting,
                    onClick: $setup.handleQuitGroup
                  }, " 退出群聊 ", 8, ["disabled"])) : vue.createCommentVNode("v-if", true),
                  $setup.isOwner ? (vue.openBlock(), vue.createElementBlock("button", {
                    key: 2,
                    class: "action-btn delete",
                    disabled: $setup.isSubmitting,
                    onClick: $setup.handleDeleteGroup
                  }, " 解散群聊 ", 8, ["disabled"])) : vue.createCommentVNode("v-if", true)
                ])
              ])
            ],
            2112
            /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
          ))
        ]),
        vue.createCommentVNode(" 成员操作菜单 "),
        vue.createVNode($setup["ActionMenu"], {
          visible: $setup.showMemberActionMenu,
          items: $setup.memberActionMenuItems,
          position: "bottom",
          onSelect: $setup.handleMemberActionSelect,
          onClose: _cache[0] || (_cache[0] = ($event) => $setup.showMemberActionMenu = false)
        }, null, 8, ["visible", "items"])
      ],
      64
      /* STABLE_FRAGMENT */
    );
  }
  const PagesGroupSettingGroupSetting = /* @__PURE__ */ _export_sfc(_sfc_main$1, [["render", _sfc_render$1], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/pages/group-setting/group-setting.vue"]]);
  __definePage("pages/login/login", PagesLoginLogin);
  __definePage("pages/register/register", PagesRegisterRegister);
  __definePage("pages/forgot-password/forgot-password", PagesForgotPasswordForgotPassword);
  __definePage("pages/change-password/change-password", PagesChangePasswordChangePassword);
  __definePage("pages/me/me", PagesMeMe);
  __definePage("pages/me/edit-profile", PagesMeEditProfile);
  __definePage("pages/message-list/message-list", PagesMessageListMessageList);
  __definePage("pages/contacts/contacts", PagesContactsContacts);
  __definePage("pages/moments/moments", PagesMomentsMoments);
  __definePage("pages/moments/publish", PagesMomentsPublish);
  __definePage("pages/moments/detail", PagesMomentsDetail);
  __definePage("pages/chatroom/chatroom", PagesChatroomChatroom);
  __definePage("pages/add-contact/add-contact", PagesAddContactAddContact);
  __definePage("pages/friend-setting/friend-setting", PagesFriendSettingFriendSetting);
  __definePage("pages/group/create-group", PagesGroupCreateGroup);
  __definePage("pages/group/edit-group", PagesGroupEditGroup);
  __definePage("pages/group/add-members", PagesGroupAddMembers);
  __definePage("pages/group/join-group", PagesGroupJoinGroup);
  __definePage("pages/group-setting/group-setting", PagesGroupSettingGroupSetting);
  const PROTECTED_ROUTES = [
    "pages/me/me",
    "pages/me/edit-profile",
    "pages/message-list/message-list",
    "pages/contacts/contacts",
    "pages/moments/moments"
    // 其他需要登录的页面
  ];
  const isProtectedRoute = (pagePath) => {
    return PROTECTED_ROUTES.some((route) => pagePath.startsWith(route));
  };
  const setupRouterGuard = () => {
    const guardPages = ["navigateTo", "redirectTo", "reLaunch", "switchTab"];
    guardPages.forEach((method) => {
      const originalMethod = uni[method];
      uni[method] = (options) => {
        const url = options.url;
        const pagePath = url.split("?")[0];
        if (isProtectedRoute(pagePath) && !isAuthenticated()) {
          formatAppLog("log", "at utils/router-guard.js:40", `访问受保护页面 ${pagePath} 被拦截，用户未登录`);
          uni.showToast({
            title: "请先登录",
            icon: "none"
          });
          if (method === "switchTab") {
            setTimeout(() => {
              uni.navigateTo({
                url: "/pages/login/login"
              });
            }, 1500);
            return;
          }
          originalMethod.call(uni, {
            ...options,
            url: "/pages/login/login"
          });
          return;
        }
        originalMethod.call(uni, options);
      };
    });
  };
  class WebSocketHandler {
    constructor() {
      this.initialized = false;
    }
    /**
     * 初始化处理器，设置消息监听
     */
    init() {
      if (this.initialized)
        return;
      websocketClient.addMessageListener(this.handleWebSocketMessage.bind(this));
      this.initialized = true;
      formatAppLog("log", "at utils/websocket-handler.js:24", "WebSocket消息处理器初始化完成");
    }
    /**
     * 处理WebSocket消息
     * @param {Object} message - 接收到的消息对象
     */
    handleWebSocketMessage(message) {
      formatAppLog("log", "at utils/websocket-handler.js:32", "收到WebSocket消息:", message);
      try {
        if (message.type === "private_message") {
          this.handlePrivateMessage(message.data);
        } else if (message.type === "group_message") {
          this.handleGroupMessage(message.data);
        }
      } catch (error) {
        formatAppLog("error", "at utils/websocket-handler.js:42", "处理WebSocket消息出错:", error);
      }
    }
    /**
     * 处理私聊消息
     * @param {Object} messageData - 消息数据
     */
    async handlePrivateMessage(messageData) {
      if (!messageData)
        return;
      const currentUserId = this.getCurrentUserId();
      if (!currentUserId)
        return;
      if (currentUserId === messageData.receiverId) {
        try {
          await updatePrivateConversation(messageData.senderId, messageData.id);
          messageNotification.refresh();
          formatAppLog("log", "at utils/websocket-handler.js:66", "已为私聊消息创建/更新会话");
        } catch (error) {
          formatAppLog("error", "at utils/websocket-handler.js:68", "为私聊消息创建/更新会话失败:", error);
        }
      }
    }
    /**
     * 处理群聊消息
     * @param {Object} messageData - 消息数据
     */
    async handleGroupMessage(messageData) {
      if (!messageData || !messageData.groupId)
        return;
      const currentUserId = this.getCurrentUserId();
      if (!currentUserId)
        return;
      if (currentUserId === messageData.senderId) {
        return;
      }
      try {
        await updateGroupConversation(messageData.groupId, messageData.id);
        messageNotification.refresh();
        formatAppLog("log", "at utils/websocket-handler.js:96", "已为群聊消息创建/更新会话");
      } catch (error) {
        formatAppLog("error", "at utils/websocket-handler.js:98", "为群聊消息创建/更新会话失败:", error);
      }
    }
    /**
     * 获取当前用户ID
     * @returns {string|null} 当前用户ID
     */
    getCurrentUserId() {
      try {
        const userInfoStr = uni.getStorageSync("userInfo");
        if (!userInfoStr)
          return null;
        const userInfo2 = typeof userInfoStr === "string" ? JSON.parse(userInfoStr) : userInfoStr;
        return (userInfo2 == null ? void 0 : userInfo2.id) || null;
      } catch (error) {
        formatAppLog("error", "at utils/websocket-handler.js:115", "获取当前用户ID失败:", error);
        return null;
      }
    }
  }
  const websocketHandler = new WebSocketHandler();
  const TAB_PATHS = [
    "/pages/message-list/message-list",
    "/pages/contacts/contacts",
    "/pages/moments/moments",
    "/pages/me/me"
  ];
  let lastSwitchTime = 0;
  let isSwitching = false;
  const THROTTLE_INTERVAL = 500;
  const ALLOW_CIRCULAR = true;
  const getCurrentTabIndex = (path) => {
    if (!path)
      return -1;
    const cleanPath = path.split("?")[0];
    for (let i = 0; i < TAB_PATHS.length; i++) {
      if (cleanPath.includes(TAB_PATHS[i])) {
        return i;
      }
    }
    return -1;
  };
  const getNextTab = (currentIndex, direction = "next") => {
    const totalTabs = TAB_PATHS.length;
    if (direction === "next") {
      if (currentIndex === totalTabs - 1 && !ALLOW_CIRCULAR) {
        return currentIndex;
      }
      return (currentIndex + 1) % totalTabs;
    } else {
      if (currentIndex === 0 && !ALLOW_CIRCULAR) {
        return currentIndex;
      }
      return (currentIndex - 1 + totalTabs) % totalTabs;
    }
  };
  const handleSwipe = (currentIndex, direction) => {
    if (isSwitching)
      return;
    const now2 = Date.now();
    if (now2 - lastSwitchTime < THROTTLE_INTERVAL) {
      formatAppLog("log", "at utils/swipe-handler.js:64", "滑动过于频繁，忽略此次切换");
      return;
    }
    if (currentIndex < 0)
      return;
    const nextIndex = getNextTab(currentIndex, direction);
    if (nextIndex === currentIndex)
      return;
    isSwitching = true;
    lastSwitchTime = now2;
    const animationType = direction === "next" ? "slide-left" : "slide-right";
    uni.switchTab({
      url: TAB_PATHS[nextIndex],
      animationType,
      success: () => {
        uni.$emit("pageChanged", nextIndex);
        formatAppLog("log", "at utils/swipe-handler.js:90", `滑动切换成功: ${currentIndex} -> ${nextIndex} (${direction})`);
        setTimeout(() => {
          isSwitching = false;
        }, 300);
      },
      fail: (err) => {
        formatAppLog("error", "at utils/swipe-handler.js:98", "滑动切换失败:", err);
        isSwitching = false;
      },
      complete: () => {
        setTimeout(() => {
          isSwitching = false;
        }, 500);
      }
    });
  };
  const initSwipeListener = () => {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    const minDistance = 80;
    const maxVerticalDistance = 60;
    const maxTime = 300;
    const shouldIgnoreSwipe = (event) => {
      const target = event.target || {};
      const tagName = (target.tagName || "").toLowerCase();
      const ignoreElements = ["input", "textarea", "slider", "switch", "scroll-view"];
      let currentElement = target;
      while (currentElement) {
        const className = currentElement.className || "";
        if (typeof className === "string") {
          if (className.includes("scroll-area") || className.includes("chatroom-body") || className.includes("image-viewer") || className.includes("swiper") || className.includes("no-swipe")) {
            return true;
          }
        }
        currentElement = currentElement.parentElement;
      }
      return ignoreElements.includes(tagName);
    };
    uni.onTouchStart((event) => {
      startX = event.touches[0].pageX;
      startY = event.touches[0].pageY;
      startTime = Date.now();
    });
    uni.onTouchEnd((event) => {
      if (!event.changedTouches || !event.changedTouches[0])
        return;
      if (shouldIgnoreSwipe(event))
        return;
      const endX = event.changedTouches[0].pageX;
      const endY = event.changedTouches[0].pageY;
      const endTime = Date.now();
      if (endTime - startTime > maxTime)
        return;
      const diffX = endX - startX;
      const diffY = Math.abs(endY - startY);
      if (diffY > maxVerticalDistance || Math.abs(diffX) < minDistance)
        return;
      const pages = getCurrentPages();
      if (pages.length === 0)
        return;
      const currentPage = pages[pages.length - 1];
      const currentPath = currentPage.route;
      const currentIndex = getCurrentTabIndex(currentPath);
      if (currentIndex < 0)
        return;
      if (diffX < 0) {
        handleSwipe(currentIndex, "next");
      } else if (diffX > 0) {
        handleSwipe(currentIndex, "prev");
      }
    });
    formatAppLog("log", "at utils/swipe-handler.js:197", "滑动切换监听器已初始化");
  };
  const swipeHandler = {
    initSwipeListener
  };
  const _sfc_main = {
    onLaunch: function() {
      formatAppLog("log", "at App.vue:14", "App Launch");
      const userStore = useUserStore();
      userStore.initFromStorage();
      useMessageStore();
      setupRouterGuard();
      this.checkLoginStatus();
      this.initWebSocket();
      this.startMessageNotification();
      this.initWebSocketHandler();
      this.ensureTabBarHidden();
      this.initSwipeHandler();
      this.setupRouteChangeListener();
    },
    methods: {
      // 检查用户登录状态，未登录时跳转到登录页
      checkLoginStatus() {
        setTimeout(() => {
          if (!isAuthenticated()) {
            formatAppLog("log", "at App.vue:55", "用户未登录，跳转到登录页");
            uni.reLaunch({
              url: "/pages/login/login",
              success: () => formatAppLog("log", "at App.vue:60", "成功跳转到登录页"),
              fail: (err) => formatAppLog("error", "at App.vue:61", "跳转失败", err)
            });
          } else {
            formatAppLog("log", "at App.vue:64", "用户已登录");
            const messageStore = useMessageStore();
            messageStore.fetchConversationsAndUpdateUnread();
          }
        }, 300);
      },
      // 初始化WebSocket连接
      initWebSocket() {
        if (isAuthenticated()) {
          formatAppLog("log", "at App.vue:76", "尝试建立WebSocket连接");
          websocketClient.connect();
          websocketClient.addConnectionListener((isConnected) => {
            formatAppLog("log", "at App.vue:81", "全局WebSocket连接状态:", isConnected ? "已连接" : "已断开");
          });
          websocketClient.addMessageListener((message) => {
            if (message.type === "private_message" || message.type === "group_message") {
              messageNotification.refresh();
              const messageStore = useMessageStore();
              messageStore.fetchConversationsAndUpdateUnread();
              if (!this._lastRefreshTime || Date.now() - this._lastRefreshTime > 1e3) {
                uni.$emit("refreshUnread");
                this._lastRefreshTime = Date.now();
              }
            }
          });
        }
      },
      // 初始化WebSocket全局消息处理器
      initWebSocketHandler() {
        if (isAuthenticated()) {
          websocketHandler.init();
        }
      },
      // 启动消息通知服务
      startMessageNotification() {
        if (isAuthenticated()) {
          messageNotification.startService();
        }
      },
      // 确保标签栏被隐藏
      ensureTabBarHidden() {
        try {
          uni.hideTabBar({
            animation: false
          });
        } catch (e) {
          formatAppLog("error", "at App.vue:127", "App.vue: 隐藏标签栏失败", e);
        }
        const hideTimings = [100, 300, 600, 1e3, 2e3];
        hideTimings.forEach((timing) => {
          setTimeout(() => {
            try {
              uni.hideTabBar({
                animation: false
              });
            } catch (e) {
              formatAppLog("error", "at App.vue:139", `App.vue: ${timing}ms隐藏标签栏失败`, e);
            }
          }, timing);
        });
      },
      // 初始化滑动处理器
      initSwipeHandler() {
        swipeHandler.initSwipeListener();
      },
      // 设置路由变化监听器
      setupRouteChangeListener() {
        const methods = ["navigateTo", "redirectTo", "switchTab", "reLaunch"];
        methods.forEach((method) => {
          const original = uni[method];
          uni[method] = (options) => {
            original.call(uni, {
              ...options,
              success: (res) => {
                setTimeout(() => {
                  uni.$emit("routeChanged");
                  setTimeout(() => {
                    const pages = getCurrentPages();
                    if (pages && pages.length > 0) {
                      const currentPage = pages[pages.length - 1];
                      const route = currentPage.route;
                      const isTabPage = [
                        "pages/message-list/message-list",
                        "pages/contacts/contacts",
                        "pages/moments/moments",
                        "pages/me/me"
                      ].includes(route);
                      if (isTabPage) {
                        uni.$emit("tabPageShow", route);
                        this.ensureTabBarHidden();
                      }
                    }
                  }, 50);
                }, 0);
                options.success && options.success(res);
              },
              fail: (err) => {
                options.fail && options.fail(err);
              }
            });
          };
        });
      }
    },
    onShow: function() {
      formatAppLog("log", "at App.vue:203", "App Show");
      this.ensureTabBarHidden();
      if (isAuthenticated()) {
        websocketClient.connect();
        messageNotification.refresh();
      }
      const pages = getCurrentPages();
      if (pages && pages.length > 0) {
        const currentPage = pages[pages.length - 1];
        const pagePath = currentPage.route || "";
        uni.$emit("onShow", pagePath);
      }
    },
    onHide: function() {
      formatAppLog("log", "at App.vue:226", "App Hide");
    }
  };
  function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
    const _component_TabBarInit = vue.resolveComponent("TabBarInit");
    return vue.openBlock(), vue.createBlock(_component_TabBarInit);
  }
  const App = /* @__PURE__ */ _export_sfc(_sfc_main, [["render", _sfc_render], ["__file", "C:/Users/23128/Desktop/IM-platform/IM-frontend/App.vue"]]);
  function createApp() {
    const app = vue.createVueApp(App);
    const pinia = createPinia();
    app.use(pinia);
    return {
      app
    };
  }
  const { app: __app__, Vuex: __Vuex__, Pinia: __Pinia__ } = createApp();
  uni.Vuex = __Vuex__;
  uni.Pinia = __Pinia__;
  __app__.provide("__globalStyles", __uniConfig.styles);
  __app__._component.mpType = "app";
  __app__._component.render = () => {
  };
  __app__.mount("#app");
})(Vue);
