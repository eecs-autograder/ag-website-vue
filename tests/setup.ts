import { config, enableAutoUnmount, mount, shallowMount } from '@vue/test-utils';

import '@testing-library/jest-dom';
import { HttpClient } from "ag-client-typescript";
import * as sinon from 'sinon';

import {
    make_user,
    reset_provided_global_data,
    set_global_current_user
} from '@/tests/data_utils';
import { vi } from 'vitest';
import { routeLocationKey, routerKey } from 'vue-router';

// Render slot content in stubs, e.g. the text of a stubbed <router-link>.
config.global.renderStubDefaultSlot = true;

beforeAll(() => {
    // IMPORTANT: The port in this url must be the same as the port being listened to
    // in run_tests.py.
    HttpClient.get_instance().set_base_url('http://localhost:9999/api/');
});

// jsdom doesn't implement IntersectionObserver.
window.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
} as unknown as typeof IntersectionObserver;

// Unmounts everything that was mounted during a test case at the end of it.
enableAutoUnmount(afterEach);

// Like mount(), but attaches the component to the document. Computed styles (and
// therefore isVisible()) and focus only work for elements that are in the document.
export const managed_mount: typeof mount = (component: any, options?: any) => {
    return mount(component, {attachTo: document.body, ...options});
};

// Like managed_mount(), but uses shallowMount().
export const managed_shallow_mount: typeof shallowMount = (component: any, options?: any) => {
    return shallowMount(component, {attachTo: document.body, ...options});
};

// Returns a value for the "global.provide" mounting option that makes useRoute() and useRouter()
// return the given objects.
export function provide_router({route = {}, router = {}}: {route?: object, router?: object}) {
    return {[routeLocationKey]: route, [routerKey]: router};
}

beforeEach(() => {
    set_global_current_user(make_user());
    vi.useFakeTimers();

    const route = {
        path: '',
        hash: '',
        query: {},
        params: {},
        fullPath: '',
        matched: [],
    };
    Object.assign(
        config.global.provide,
        provide_router({route, router: {replace: sinon.stub().resolves()}})
    );
});

afterEach(() => {
    sinon.restore();
    vi.useRealTimers();

    reset_provided_global_data();
});
