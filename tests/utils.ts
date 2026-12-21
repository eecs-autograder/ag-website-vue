import { DOMWrapper, VueWrapper } from "@vue/test-utils";
import { castArray, isPlainObject } from 'lodash';
import { nextTick } from 'vue';

import APIErrors from "@/components/api_errors.vue";
import ValidatedInput from "@/components/validated_input.vue";
import ValidatedIntInput from "@/components/validated_input/ValidatedIntInput.vue";
import { assert_not_null } from '@/utils';
import { vi } from 'vitest';

export { sleep } from '@/utils';

// Either a component or an element.
type AnyWrapper = any;

type DonePredicateFunc = (wrapper: VueWrapper<any>) => boolean;

// Awaits wrapper.vm.$nextTick() until done_predicate returns true or
// max_awaits is reached.
// Returns the final value of done_predicate.
export async function wait_until(
    wrapper: VueWrapper<any>, done_predicate: DonePredicateFunc, max_awaits = 10
): Promise<boolean> {
    await wrapper.vm.$nextTick();
    for (let i = 0; i < max_awaits && !done_predicate(wrapper); ++i) {
        await wrapper.vm.$nextTick();
    }

    return done_predicate(wrapper);
}

// Like wait_until(), but always awaits wrapper.vm.$nextTick() num_waits times.
export async function wait_fixed(wrapper: VueWrapper<any>, num_waits: number) {
    for (let i = 0; i < num_waits; ++i) {
        await wrapper.vm.$nextTick();
    }
}

// A specialized version of wait_until() that waits until wrapper.vm.d_loading is false.
export async function wait_for_load(
    wrapper: VueWrapper<any>, max_awaits = 10
) {
    return wait_until(wrapper, wrap => !wrap.vm.d_loading, max_awaits);
}

export async function new_wait_for_load(
    wrapper: VueWrapper<any>, max_awaits = 10
) {
    return wait_until(wrapper, wrap => !wrap.vm.is_loading(), max_awaits);
}

// Sets the text for the given validaded input wrapper and triggers an update.
// Prefer calling this function rather than inlining its definition so that our tests
// are more robust against changes to the ValidatedInput implementation.
export function set_validated_input_text(wrapper: AnyWrapper, value: string) {
    return wrapper.find('.input').setValue(value);
}

// Gets the text that is currently entered in the validated input.
// Prefer calling this function rather than inlining its definition so that our tests
// are more robust against changes to the ValidatedInput implementation.
export function get_validated_input_text(wrapper: AnyWrapper): string {
    return (<HTMLInputElement> wrapper.find('.input').element).value;
}

// Verifies that the given wrapper holds a ValidatedInput and returns whether it is valid.
export function validated_input_is_valid(wrapper: AnyWrapper): boolean {
    let validated_input = <ValidatedInput> wrapper.vm;
    if (validated_input.is_valid === undefined) {
        throw new TypeError(
            'Expected a ValidatedInput component, '
            + 'but the given component has no "is_valid" attribute.'
        );
    }
    return validated_input.is_valid;
}

export function new_validated_input_is_valid(wrapper: AnyWrapper): boolean {
    const validated_input = wrapper.vm
    if (validated_input.state.is_valid === undefined) {
        throw new TypeError(
            'Expected a ValidatedInput component, '
            + 'but the given component has no "is_valid" attribute.'
        );
    }
    return validated_input.state.is_valid;
}

// Verifies that the given wrapper holds an input tag and returns whether it is checked.
// Also verifies that the input tag is a checkbox or radio button.
export function checkbox_is_checked(wrapper: AnyWrapper): boolean {
    assert_is_html_input_or_select(wrapper);
    if (wrapper.element.type !== 'checkbox' && wrapper.element.type !== 'radio') {
        throw new TypeError(
            `Expected a checkbox or radio button, but got "${wrapper.element.type }"`);
    }

    return wrapper.element.checked;
}

// Verifies that the given wrapper holds either an input, select, or option tag,
// and checks whether that element has the expected value, failing the current test
// if it does not.
export function expect_html_element_has_value(wrapper: AnyWrapper, expected: unknown) {
    assert_is_html_input_or_select(wrapper);
    expect(wrapper.element.value).toEqual(expected);
}

// Like expect_html_element_has_value, but works only on SelectObject components.
export function expect_select_object_has_value(wrapper: AnyWrapper, expected: unknown) {
    expect_html_element_has_value(wrapper.find('.select'), expected);
}

type InputOrSelect = AnyWrapper
                     & {element: HTMLInputElement & HTMLSelectElement & HTMLOptionElement};
function assert_is_html_input_or_select(wrapper: AnyWrapper): asserts wrapper is InputOrSelect {
    if (!['input', 'select', 'option'].includes(wrapper.element.tagName.toLowerCase())) {
        throw new TypeError(
            `Expected an input, select, or option tag, but got ${wrapper.element.tagName}`);
    }
}

// Sets the selected item of a select-object tag.
// Note that select_value should be the value used to identify the object, not
// the object itself.
export function set_select_object_value(select_object_wrapper: AnyWrapper,
                                        select_value: unknown) {
    return select_object_wrapper.find('.select').setValue(select_value);
}

export function compress_whitespace(str: string): string {
    return str.trim().replace(/\s+/g, ' ');
}

export async function do_invalid_text_input_test(
    component_wrapper: AnyWrapper,
    input_selector: RefSelector,
    invalid_text: string,
    save_button_selector: string | null
) {
    let input_wrapper = component_wrapper.findComponent(input_selector);
    expect(validated_input_is_valid(input_wrapper)).toEqual(true);
    if (save_button_selector !== null) {
        expect(component_wrapper.find(save_button_selector).element).not.toBeDisabled();
    }

    await set_validated_input_text(input_wrapper, invalid_text);

    expect(validated_input_is_valid(input_wrapper)).toEqual(false);

    if (save_button_selector !== null)  {
        let save_button_wrapper = component_wrapper.find(save_button_selector);
        expect(save_button_wrapper.element).toBeDisabled();
    }
}

export async function do_input_blank_or_not_integer_test(
    component_wrapper: AnyWrapper,
    input_selector: RefSelector,
    save_button_selector: string | null
) {
    let input_wrapper = component_wrapper.findComponent(input_selector);
    let original_text = get_validated_input_text(input_wrapper);

    await do_invalid_text_input_test(component_wrapper, input_selector, ' ', save_button_selector);
    await set_validated_input_text(input_wrapper, original_text);
    return do_invalid_text_input_test(
        component_wrapper, input_selector, 'not num', save_button_selector);
}

// Use find_component() instead
export function find_by_name(wrapper: AnyWrapper, name: string): VueWrapper<any> {
    return <VueWrapper<any>> wrapper.findComponent({name: name});
}

// Thin wrapper around Wrapper.findComponent(<component class>) to ensure that
// .vm on the returned wrapper has the right type when running the vue build.
export function find_component(
    wrapper: AnyWrapper,
    component: VueClass<T>
): VueWrapper<any> {
    return <VueWrapper<any>> wrapper.findComponent(component);
}

// Thin wrapper around Wrapper.findAllComponents(<component class>) to ensure that
// .vm on the returned wrappers has the right type when running the vue build.
export function find_all_components(
    wrapper: AnyWrapper,
    component: VueClass<T>
): WrapperArray<T> {
    return <WrapperArray<T>> wrapper.findAllComponents(component);
}

// Thin wrapper function around the vue-test-utils Wrapper.emitted('string') method.
// Asserts that the result of wrapper.emitted(event_name) is not undefined
// and returns that result with a narrowed type.
export function emitted(wrapper: AnyWrapper, event_name: string) {
    let result = wrapper.emitted(event_name);
    assert_not_null(result);
    return result;
}

// A type-checked version of wrapper.setProps()
// Note that type checking does not cover whether the items in "props"
// are input properties (as opposed to data members) for the component.
export function set_props(wrapper: VueWrapper<any>, props: Partial<T>) {
    return wrapper.setProps(props);
}

// A type-checked version of wrapper.setData(). This function also introduces
// an optional "recursive" flag (defaults to true to match wrapper.setData()).
// When set to false, this function will only set the top-level keys rather
// than recursing when the value is an object.
//
// Note that type checking does not cover whether the items in "data"
// are data members (as opposed to input properties) for the component.
// Finds the components with the given ref name. Unlike wrapper.findAllComponents(), this
// supports refs inside of v-for.
export function find_all_by_ref(wrapper: VueWrapper<any>, ref: string): VueWrapper<any>[] {
    const instances = castArray(wrapper.vm.$refs[ref] ?? []);
    return wrapper.findAllComponents('*').filter(
        item => instances.some(instance => instance.$ === item.vm.$)) as VueWrapper<any>[];
}

export function set_data(wrapper: VueWrapper<any>, data: object, recursive = true) {
    for (let [key, value] of Object.entries(data)) {
        if (recursive && isPlainObject(value) && wrapper.vm[key]) {
            merge_data(wrapper.vm[key], value);
        }
        else {
            wrapper.vm[key] = value;
        }
    }
    return nextTick();
}

function merge_data(target: Record<string, unknown>, source: object) {
    for (let [key, value] of Object.entries(source)) {
        if (isPlainObject(value) && target[key]) {
            merge_data(target[key] as Record<string, unknown>, value);
        }
        else {
            target[key] = value;
        }
    }
}

export function api_error_count(wrapper: AnyWrapper, selector: RefSelector) {
    return (<APIErrors> wrapper.findComponent(selector).vm).state.api_errors.length;
}

export function expect_has_class(wrapper: AnyWrapper, class_: string) {
    let class_list = Array.from(wrapper.element.classList);
    if (!class_list.includes(class_)) {
        fail(`CSS class "${class_}" not found in [${class_list.join(', ')}]`);
    }
}

export function expect_not_has_class(wrapper: AnyWrapper, class_: string) {
    let class_list = Array.from(wrapper.element.classList);
    if (class_list.includes(class_)) {
        fail(`CSS class "${class_}" unexpectedly found in [${class_list.join(', ')}]`);
    }
}

export function find_collapsible_section_header(wrapper: AnyWrapper): DOMWrapper<Element> {
    return wrapper.find('[data-testid=collapsible-section-header]');
}

/**
 * jsdom performs no layout, so focus-trap considers every element hidden and
 * won't move focus into a modal. Call this before opening a modal in a test
 * that checks where focus lands, and mount with `attachTo: document.body`.
 */
export function stub_layout_for_focus_trap() {
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue(
        [{width: 10, height: 10}] as unknown as DOMRectList
    );
}

/**
 * Asserts that the open dialog in `wrapper` has an accessible name, that the
 * name comes from a heading, and that the heading has focus. Requires fake
 * timers and the setup described in stub_layout_for_focus_trap().
 */
export function expect_dialog_focuses_heading(wrapper: AnyWrapper) {
    // focus-trap applies initial focus in a setTimeout.
    vi.advanceTimersByTime(1);

    const dialog = wrapper.get('[role=dialog]').element;
    expect(dialog).toHaveAccessibleName();

    const heading = document.getElementById(dialog.getAttribute('aria-labelledby')!);
    expect(heading?.tagName).toMatch(/^H[1-6]$/);
    expect(heading).toHaveFocus();
}
