import { mount, Wrapper } from '@vue/test-utils';

import {
    MutationTestSuite
} from 'ag-client-typescript';
import * as sinon from "sinon";

import MutationCommands from '@/components/project_admin/mutation_suites/mutation_commands.vue';

import { make_course, make_mutation_test_suite } from '@/tests/data_utils';
import {
    checkbox_is_checked, emitted, set_data,
} from '@/tests/utils';


describe('MutationCommands tests', () => {
    let wrapper: Wrapper<MutationCommands>;
    let mutation_test_suite: MutationTestSuite;

    beforeEach(() => {
        mutation_test_suite = make_mutation_test_suite(make_course().pk);

        wrapper = mount(MutationCommands, {
            props: {
                modelValue: mutation_test_suite
            }
        });
    });

    afterEach(() => {
        sinon.restore();

        if (wrapper.exists()) {
            wrapper.unmount();
        }
    });

    test('use_setup_command binding', async () => {
        let checkbox = wrapper.find('#use-setup-command');

        await checkbox.setValue(true);
        expect(wrapper.vm.d_mutation_test_suite!.use_setup_command).toEqual(true);
        expect(wrapper.findAll('#setup-command').length).toEqual(1);
        expect(emitted(wrapper, 'update:modelValue').length).toEqual(1);

        await checkbox.setValue(false);
        expect(wrapper.vm.d_mutation_test_suite!.use_setup_command).toEqual(false);
        expect(wrapper.findAll('#setup-command').length).toEqual(0);
        expect(emitted(wrapper, 'update:modelValue').length).toEqual(2);

        await checkbox.setValue(true);
        expect(wrapper.vm.d_mutation_test_suite!.use_setup_command).toEqual(true);
        expect(wrapper.findAll('#setup-command').length).toEqual(1);
        expect(emitted(wrapper, 'update:modelValue').length).toEqual(3);

        await set_data(wrapper, {d_mutation_test_suite: {use_setup_command: false}});
        expect(checkbox_is_checked(checkbox)).toEqual(false);
        expect(wrapper.findAll('#setup-command').length).toEqual(0);

        await set_data(wrapper, {d_mutation_test_suite: {use_setup_command: true}});
        expect(checkbox_is_checked(checkbox)).toEqual(true);
        expect(wrapper.findAll('#setup-command').length).toEqual(1);
    });

    test('value Watcher', async () => {
        let another_mutation_test_suite = make_mutation_test_suite(make_course().pk);

        expect(wrapper.vm.d_mutation_test_suite).toEqual(mutation_test_suite);

        wrapper.setProps({modelValue: another_mutation_test_suite});
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.d_mutation_test_suite).toEqual(another_mutation_test_suite);
    });
});
