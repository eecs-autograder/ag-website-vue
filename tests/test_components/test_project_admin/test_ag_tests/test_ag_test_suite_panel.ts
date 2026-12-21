import { reactive } from 'vue';
import { Wrapper } from '@vue/test-utils';

import {
    AGTestCase,
    AGTestCommand,
    AGTestSuite,
    HttpError,
    Project,
} from 'ag-client-typescript';
import * as sinon from "sinon";
import { vi } from 'vitest';

import APIErrors from '@/components/api_errors.vue';
import AGTestSuitePanel from '@/components/project_admin/ag_tests/ag_test_suite_panel.vue';
import ValidatedInput from '@/components/validated_input.vue';

import * as data_ut from '@/tests/data_utils';
import { managed_mount } from '@/tests/setup';
import {
    emitted,
    get_validated_input_text,
    set_validated_input_text,
    validated_input_is_valid,
    wait_until,
    find_all_by_ref
} from '@/tests/utils';


describe('AGTestSuitePanel tests', () => {
    let wrapper: Wrapper<AGTestSuitePanel>;
    let project: Project;
    let ag_suite: AGTestSuite;
    let ag_command: AGTestCommand;
    let case_from_different_suite: AGTestCase;

    beforeEach(() => {
        project = data_ut.make_project(data_ut.make_course().pk);
        ag_suite = data_ut.make_ag_test_suite(project.pk);

        ag_suite.ag_test_cases = [
            data_ut.make_ag_test_case(ag_suite.pk),
            data_ut.make_ag_test_case(ag_suite.pk),
            data_ut.make_ag_test_case(ag_suite.pk),
        ];

        ag_command = data_ut.make_ag_test_command(ag_suite.ag_test_cases[0].pk);

        case_from_different_suite = data_ut.make_ag_test_case(
            data_ut.make_ag_test_suite(project.pk).pk);

        wrapper = managed_mount(AGTestSuitePanel, {
            props: {
                ag_test_suite: ag_suite,
                active_ag_test_suite: null,
                active_ag_test_command: null,
                index: 0,
                suite_count: 2,
            }
        });
    });

    test('Click on suite that is closed, inactive, child command is not active', async () => {
        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item')[0][0]).toEqual(ag_suite);
        expect(wrapper.vm.d_cases_are_visible).toBe(true);
    });

    test('Click on suite that is open, inactive, child command is not active', async () => {
        let another_suite = data_ut.make_ag_test_suite(project.pk);

        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item')[0][0]).toEqual(ag_suite);

        wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.vm.$nextTick();

        wrapper.setProps({active_ag_test_suite: another_suite});
        await wrapper.vm.$nextTick();

        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item')[1][0]).toEqual(ag_suite);
        expect(wrapper.vm.d_cases_are_visible).toBe(true);
    });

    test('Click on suite that is open, active, child command is not active', async () => {
        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item').length).toEqual(1);

        wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.d_cases_are_visible).toBe(true);

        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.d_cases_are_visible).toBe(false);
    });

    test('Click on suite that is open, inactive, with active child command', async () => {
        wrapper.setProps({active_ag_test_command: ag_command});
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.d_cases_are_visible).toBe(true);

        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item')[0][0]).toEqual(ag_suite);
    });

    test('Command in suite becomes active', async () => {
        wrapper.setProps({active_ag_test_command: ag_command});
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.d_cases_are_visible).toBe(true);
        expect(wrapper.vm.is_open).toBe(true);
    });

    test('Clicking on inactive suite panel emits event', async () => {
        expect(wrapper.vm.active_ag_test_suite).toBeNull();

        wrapper.find('.panel-toggle').trigger('click');
        await wrapper.vm.$nextTick();

        expect(emitted(wrapper, 'update_active_item').length).toEqual(1);
    });

    test('d_new_case_name binding', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});

        await wrapper.find('.icons .fa-plus').trigger('click');

        let d_new_case_name_input = wrapper.findComponent({ref: 'new_case_name'});

        await set_validated_input_text(d_new_case_name_input, "Case 1");
        expect(validated_input_is_valid(d_new_case_name_input)).toBe(true);
        expect(wrapper.vm.d_new_case_name).toEqual("Case 1");

        wrapper.vm.d_new_case_name = "Case 2";
        await wrapper.vm.$nextTick();
        expect(get_validated_input_text(d_new_case_name_input)).toEqual("Case 2");
    });

    test('Add case with first command having the same name - successful', async () => {
        let new_case = data_ut.make_ag_test_case(ag_suite.pk);
        let create_case_stub = sinon.stub(AGTestCase, 'create').returns(Promise.resolve(new_case));
        let create_command_stub = sinon.stub(AGTestCommand, 'create');

        await wrapper.setProps({active_ag_test_suite: ag_suite});

        await wrapper.find('.icons .fa-plus').trigger('click');

        expect(wrapper.vm.d_new_case_name).toEqual("");
        expect(wrapper.vm.d_new_commands[0]).toEqual({name: "", cmd: ""});

        wrapper.vm.d_new_case_name = "Case 2";
        wrapper.vm.d_new_commands[0].cmd = "Sit down";
        await wrapper.vm.$nextTick();

        await wrapper.findComponent({ref: 'create_ag_test_case_form'}).trigger('submit');

        expect(create_case_stub.calledOnce).toBe(true);
        expect(create_case_stub.firstCall.args[1].name).toEqual("Case 2");
        expect(create_command_stub.calledOnce).toBe(true);
        expect(create_command_stub.firstCall.args[1].name).toEqual("Case 2");
    });

    test('Add case with two commands, first command has same name as case - successful',
         async () => {
        let new_case = data_ut.make_ag_test_case(ag_suite.pk);
        let create_case_stub = sinon.stub(AGTestCase, 'create').returns(Promise.resolve(new_case));
        let create_command_stub = sinon.stub(AGTestCommand, 'create');

        await wrapper.setProps({active_suite: ag_suite});

        await wrapper.find('.icons .fa-plus').trigger('click');

        expect(wrapper.vm.d_new_case_name).toEqual("");
        expect(wrapper.vm.d_new_commands[0]).toEqual({name: "", cmd: ""});

        wrapper.vm.d_new_case_name = "Casey";
        await wrapper.vm.$nextTick();

        await wrapper.find('.add-ag-test-command-button').trigger('click');

        wrapper.vm.d_new_commands[0].cmd = "apples";
        wrapper.vm.d_new_commands[1].name = "BANANAS";
        wrapper.vm.d_new_commands[1].cmd = "bananas";
        await wrapper.vm.$nextTick();

        await wrapper.findComponent({ref: 'create_ag_test_case_form'}).trigger('submit');
        expect(await wait_until(wrapper, w => !w.vm.d_creating_case)).toBe(true);
        await wrapper.vm.$nextTick();

        expect(create_case_stub.calledOnce).toBe(true);
        expect(create_case_stub.firstCall.args[1].name).toEqual("Casey");
        expect(create_command_stub.calledTwice).toBe(true);
        expect(create_command_stub.firstCall.args[1].name).toEqual("Casey");
        expect(create_command_stub.firstCall.args[1].cmd).toEqual("apples");
        expect(create_command_stub.secondCall.args[1].name).toEqual("BANANAS");
        expect(create_command_stub.secondCall.args[1].cmd).toEqual("bananas");
    });

    test('Add case with two commands, first command has a different name - successful',
         async () => {
        let new_case = data_ut.make_ag_test_case(ag_suite.pk);
        let create_case_stub = sinon.stub(AGTestCase, 'create').returns(Promise.resolve(new_case));
        let create_command_stub = sinon.stub(AGTestCommand, 'create');

        await wrapper.setProps({active_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        expect(wrapper.vm.d_new_case_name).toEqual("");
        expect(wrapper.vm.d_new_commands[0]).toEqual({name: "", cmd: ""});

        wrapper.vm.d_new_case_name = "Casey";
        await wrapper.vm.$nextTick();

        await wrapper.find('.add-ag-test-command-button').trigger('click');

        wrapper.vm.d_new_commands[0].name = "APPLES";
        wrapper.vm.d_new_commands[0].cmd = "apples";
        wrapper.vm.d_new_commands[1].name = "BANANAS";
        wrapper.vm.d_new_commands[1].cmd = "bananas";
        await wrapper.vm.$nextTick();

        await wrapper.findComponent({ref: 'create_ag_test_case_form'}).trigger('submit');
        expect(await wait_until(wrapper, w => !w.vm.d_creating_case)).toBe(true);
        await wrapper.vm.$nextTick();

        expect(create_case_stub.calledOnce).toBe(true);
        expect(create_case_stub.firstCall.args[1].name).toEqual("Casey");
        expect(create_command_stub.calledTwice).toBe(true);
        expect(create_command_stub.firstCall.args[1].name).toEqual("APPLES");
        expect(create_command_stub.firstCall.args[1].cmd).toEqual("apples");
        expect(create_command_stub.secondCall.args[1].name).toEqual("BANANAS");
        expect(create_command_stub.secondCall.args[1].cmd).toEqual("bananas");
    });

    test('Attempt to add case with duplicate command name present', async () => {
        let new_case = data_ut.make_ag_test_case(ag_suite.pk);

        let create_case_stub = sinon.stub(AGTestCase, 'create').returns(Promise.resolve(new_case));
        let create_command_stub = sinon.stub(AGTestCommand, 'create');

        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        expect(wrapper.vm.d_new_case_name).toEqual("");
        expect(wrapper.vm.d_new_commands[0]).toEqual({name: "", cmd: ""});

        wrapper.vm.d_new_case_name = "Casey";
        await wrapper.vm.$nextTick();

        await wrapper.find('.add-ag-test-command-button').trigger('click');
        await wrapper.find('.add-ag-test-command-button').trigger('click');

        wrapper.vm.d_new_commands[0].name = "APPLES";
        wrapper.vm.d_new_commands[0].cmd = "apples";
        wrapper.vm.d_new_commands[1].name = "BANANAS";
        wrapper.vm.d_new_commands[1].cmd = "bananas";
        wrapper.vm.d_new_commands[2].name = "APPLES";
        wrapper.vm.d_new_commands[2].cmd = "cherries";
        await wrapper.vm.$nextTick();

        await wrapper.findComponent({ref: 'create_ag_test_case_form'}).trigger('submit');

        expect(create_case_stub.callCount).toEqual(0);
        expect(create_command_stub.callCount).toEqual(0);

        expect(wrapper.findAll('.duplicate-ag-test-command-msg').length).toEqual(2);
    });

    test('Add test case - unsuccessful', async () => {
        let create_case_stub = sinon.stub(AGTestCase, 'create').returns(
            Promise.reject(
                new HttpError(
                    400,
                    {__all__: "Ag test case with this Name and AG test suite already exists."})
            )
        );
        sinon.stub(AGTestCommand, 'create');

        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        wrapper.vm.d_new_case_name = "Case A";
        wrapper.vm.d_new_commands[0].cmd = "stand up";
        await wrapper.vm.$nextTick();

        await wrapper.findComponent({ref: 'create_ag_test_case_form'}).trigger('submit');
        expect(await wait_until(wrapper, w => !w.vm.d_creating_case)).toBe(true);
        await wrapper.vm.$nextTick();
        expect(create_case_stub.callCount).toEqual(1);

        let api_errors = <APIErrors> wrapper.findComponent({ref: 'new_ag_test_case_api_errors'}).vm;
        expect(api_errors.state.api_errors.length).toBe(1);
    });

    test('Remove command from create_case_modal', async () => {
        await wrapper.setProps({active_suite: ag_suite});

        expect(wrapper.vm.d_show_new_ag_test_case_modal).toBe(false);
        expect(wrapper.findComponent({ref: 'new_ag_test_case_modal'}).exists()).toBe(false);

        await wrapper.find('.icons .fa-plus').trigger('click');

        expect(wrapper.vm.d_show_new_ag_test_case_modal).toBe(true);
        expect(wrapper.findComponent({ref: 'new_ag_test_case_modal'}).exists()).toBe(true);

        expect(wrapper.vm.d_new_case_name).toEqual("");
        expect(wrapper.vm.d_new_commands[0]).toEqual({name: "", cmd: ""});

        wrapper.vm.d_new_case_name = "Casey";
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.remove-ag-test-command-button').length).toEqual(0);

        await wrapper.find('.add-ag-test-command-button').trigger('click');
        expect(wrapper.findAll('.remove-ag-test-command-button').length).toEqual(2);

        await wrapper.find('.add-ag-test-command-button').trigger('click');
        expect(wrapper.findAll('.remove-ag-test-command-button').length).toEqual(3);

        await wrapper.findAll('.remove-ag-test-command-button').at(0).trigger('click');
        expect(wrapper.findAll('.remove-ag-test-command-button').length).toEqual(2);

        await wrapper.findAll('.remove-ag-test-command-button').at(1).trigger('click');
        expect(wrapper.findAll('.remove-ag-test-command-button').length).toEqual(0);
    });

    test('Opening and closing new test case modal preserves number of commands', async () => {
        await wrapper.setProps({active_suite: ag_suite});
        expect(wrapper.vm.ag_test_suite.ag_test_cases.length).toEqual(3);

        await wrapper.find('.icons .fa-plus').trigger('click');
        expect(wrapper.vm.d_show_new_ag_test_case_modal).toBe(true);
        expect(wrapper.findComponent({ref: 'new_ag_test_case_modal'}).exists()).toBe(true);

        wrapper.findComponent({ref: 'new_ag_test_case_modal'}).vm.$emit('close');
        await wrapper.vm.$nextTick();

        expect(wrapper.vm.ag_test_suite.ag_test_cases.length).toEqual(3);
        expect(wrapper.vm.d_show_new_ag_test_case_modal).toBe(false);
        expect(wrapper.findComponent({ref: 'new_ag_test_case_modal'}).exists()).toBe(false);
    });

    test('is_active_suite getter', async () => {
        let another_suite = data_ut.make_ag_test_suite(project.pk);
        expect(wrapper.vm.suite_is_active).toBe(false);

        await wrapper.setProps({active_ag_test_suite: ag_suite});
        expect(wrapper.vm.suite_is_active).toBe(true);

        await wrapper.setProps({active_ag_test_suite: another_suite});
        expect(wrapper.vm.suite_is_active).toBe(false);
    });

    test('error - new case name is blank', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        let new_case_name_input = wrapper.findComponent({ref: 'new_case_name'});
        let new_case_name_validator
            = <ValidatedInput> wrapper.findComponent({ref: 'new_case_name'}).vm;

        expect(new_case_name_validator.is_valid).toBe(false);

        await set_validated_input_text(new_case_name_input, "Paradise");
        expect(new_case_name_validator.is_valid).toBe(true);

        await set_validated_input_text(new_case_name_input, " ");
        expect(new_case_name_validator.is_valid).toBe(false);
        expect(wrapper.find('.modal-create-button').element).toBeDisabled();
    });

    test('new_command.name binding', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');
        await wrapper.find('.add-ag-test-command-button').trigger('click');

        let first_new_command_name_input = find_all_by_ref(wrapper, 'command_name').at(0);

        await set_validated_input_text(first_new_command_name_input, "Pasta");
        expect(validated_input_is_valid(first_new_command_name_input)).toBe(true);
        expect(wrapper.vm.d_new_commands[0].name).toEqual("Pasta");

        wrapper.vm.d_new_commands[0].name = "Pizza";
        await wrapper.vm.$nextTick();
        expect(get_validated_input_text(first_new_command_name_input)).toEqual("Pizza");
    });

    test('error - new command name is blank', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');
        await wrapper.find('.add-ag-test-command-button').trigger('click');

        let new_command_name_input = find_all_by_ref(wrapper, 'command_name').at(0);
        let new_command_name_validator = <ValidatedInput> find_all_by_ref(wrapper, 'command_name').at(0).vm;

        expect(new_command_name_validator.is_valid).toBe(false);

        await set_validated_input_text(new_command_name_input, "Great");
        expect(new_command_name_validator.is_valid).toBe(true);

        await set_validated_input_text(new_command_name_input, " ");
        expect(new_command_name_validator.is_valid).toBe(false);

        await wrapper.vm.$nextTick();
        expect(wrapper.find('.modal-create-button').element).toBeDisabled();
    });

    test('new_command.cmd binding', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        let first_new_command_input = wrapper.findComponent({ref: 'command'});

        await set_validated_input_text(first_new_command_input, "Lasagna");
        expect(validated_input_is_valid(first_new_command_input)).toBe(true);
        expect(wrapper.vm.d_new_commands[0].cmd).toEqual("Lasagna");

        wrapper.vm.d_new_commands[0].cmd = "Spaghetti";
        await wrapper.vm.$nextTick();
        expect(get_validated_input_text(first_new_command_input)).toEqual("Spaghetti");
    });

    test('error - new command is blank', async () => {
        await wrapper.setProps({active_ag_test_suite: ag_suite});
        await wrapper.find('.icons .fa-plus').trigger('click');

        let new_command_input = wrapper.findComponent({ref: 'command'});
        let new_command_validator = <ValidatedInput> wrapper.findComponent({ref: 'command'}).vm;

        expect(new_command_validator.is_valid).toBe(false);

        await set_validated_input_text(new_command_input, "Splendid");
        expect(new_command_validator.is_valid).toBe(true);

        await set_validated_input_text(new_command_input, " ");
        expect(new_command_validator.is_valid).toBe(false);

        await wrapper.vm.$nextTick();
        expect(wrapper.find('.modal-create-button').element).toBeDisabled();
    });

    test('Watcher for test_suite', async () => {
        let another_suite = data_ut.make_ag_test_suite(project.pk);
        expect(wrapper.vm.ag_test_suite).toEqual(ag_suite);

        await wrapper.setProps({ag_test_suite: another_suite});
        expect(wrapper.vm.ag_test_suite).toEqual(another_suite);
    });

    test('duplicate_command_name getter', async () => {
        wrapper.vm.d_new_commands = [
            {name: "Anna", cmd: "Kendrick"}
        ];
        expect(wrapper.vm.duplicate_command_name).toEqual("");

        wrapper.vm.d_new_commands = [
            {name: "Anna", cmd: "Kendrick"},
            {name: "Rebel", cmd: "Wilson"}
        ]; // different names
        expect(wrapper.vm.duplicate_command_name).toEqual("");

        wrapper.vm.d_new_commands = [
            {name: "Anna", cmd: "Kendrick"},
            {name: "Anna", cmd: "Camp"}
        ]; // same name
        expect(wrapper.vm.duplicate_command_name).toEqual("Anna");

        wrapper.vm.d_new_commands = [
            {name: "Adam", cmd: "DeVine"},
            {name: "Adam", cmd: "Levine"},
            {name: "Brittany", cmd: "Snow"}
        ];  // 1 and 2 same name
        expect(wrapper.vm.duplicate_command_name).toEqual("Adam");

        wrapper.vm.d_new_commands = [
            {name: "Ester", cmd: "Dean"},
            {name: "Anna", cmd: "Camp"},
            {name: "Anna", cmd: "Kendrick"}
        ];  // 2 and 3 same name
        expect(wrapper.vm.duplicate_command_name).toEqual("Anna");

        wrapper.vm.d_new_commands = [
            {name: "Adam", cmd: "DeVine"},
            {name: "Brittany", cmd: "Snow"},
            {name: "Adam", cmd: "Levine"}
        ];  // 1 and 3 same name
        expect(wrapper.vm.duplicate_command_name).toEqual("Adam");

        wrapper.vm.d_new_commands = [
            {name: "Ester", cmd: "Dean"},
            {name: "Anna", cmd: "Camp"},
            {name: "Rebel", cmd: "Wilson"}
        ];  // all have different names
        expect(wrapper.vm.duplicate_command_name).toEqual("");
    });
});

test('Move up button emits move_up event', async () => {
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 1,
            suite_count: 3,
        }
    });
    await wrapper.find('[aria-label="Move up"]').trigger('click');
    expect(emitted(wrapper, 'move_up').length).toEqual(1);
});

test('Move down button emits move_down event', async () => {
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 1,
            suite_count: 3,
        }
    });
    await wrapper.find('[aria-label="Move down"]').trigger('click');
    expect(emitted(wrapper, 'move_down').length).toEqual(1);
});

test('Move up button disabled when suite is first', async () => {
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 3,
        }
    });
    expect(
        (wrapper.find('[aria-label="Move up"]').element as HTMLButtonElement).disabled
    ).toBe(true);
});

test('Move down button disabled when suite is last', async () => {
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 2,
            suite_count: 3,
        }
    });
    expect(
        (wrapper.find('[aria-label="Move down"]').element as HTMLButtonElement).disabled
    ).toBe(true);
});

test('Move test case up', async () => {
    vi.useFakeTimers();
    let order_stub = sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        }
    });

    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();
    // [0] = suite move-up, [1] = case[0] move-up, [2] = case[1] move-up
    wrapper.findAll('[aria-label="Move up"]').at(2).trigger('click');
    await wrapper.vm.$nextTick();
    await vi.runAllTimersAsync();

    expect(suite.ag_test_cases).toEqual([test_cases[1], test_cases[0], test_cases[2]]);
    expect(order_stub.calledOnceWith(
        suite.pk, [test_cases[1].pk, test_cases[0].pk, test_cases[2].pk]
    )).toBe(true);
    vi.useRealTimers();
});

test('Move test case down', async () => {
    vi.useFakeTimers();
    let order_stub = sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: suite,
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        }
    });

    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();
    // [0] = suite move-down, [1] = case[0] move-down, [2] = case[1] move-down
    wrapper.findAll('[aria-label="Move down"]').at(2).trigger('click');
    await wrapper.vm.$nextTick();
    await vi.runAllTimersAsync();

    expect(suite.ag_test_cases).toEqual([test_cases[0], test_cases[2], test_cases[1]]);
    expect(order_stub.calledOnceWith(
        suite.pk, [test_cases[0].pk, test_cases[2].pk, test_cases[1].pk]
    )).toBe(true);
    vi.useRealTimers();
});

test('Focus stays on move up button after moving case up to non-boundary position', async () => {
    sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: reactive(suite),
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        },
        attachTo: document.body,
    });
    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();

    // [0]=suite Move up, [1]=case[0] Move up (disabled), [2]=case[1], [3]=case[2]
    wrapper.findAll('[aria-label="Move up"]').at(3).trigger('click');
    // case[2] moves to DOM position 1 among test cases.
    const find_expected = () => wrapper.findAll('.ag-test-case').at(1)
        .find('[aria-label="Move up"]').element;
    await wait_until(wrapper, () => document.activeElement === find_expected());
    expect(document.activeElement).toBe(find_expected());
});

test('Focus falls back to move down when case moves to first position', async () => {
    sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: reactive(suite),
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        },
        attachTo: document.body,
    });
    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();

    // [0]=suite Move up, [1]=case[0] Move up (disabled), [2]=case[1]
    wrapper.findAll('[aria-label="Move up"]').at(2).trigger('click');
    // case[1] moves to DOM position 0 (first) among test cases,
    // so move-up is disabled — fallback to move-down.
    const find_expected = () => wrapper.findAll('.ag-test-case').at(0)
        .find('[aria-label="Move down"]').element;
    await wait_until(wrapper, () => document.activeElement === find_expected());
    expect(document.activeElement).toBe(find_expected());
});

test('Focus stays on move down button after moving case down to non-boundary position', async () => {
    sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: reactive(suite),
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        },
        attachTo: document.body,
    });
    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();

    // [0]=suite Move down (disabled, suite_count=1), [1]=case[0], [2]=case[1], [3]=case[2], [4]=case[3] (disabled)
    wrapper.findAll('[aria-label="Move down"]').at(1).trigger('click');
    // case[0] moves to DOM position 1 (non-boundary) among test cases.
    // Focus stays on move-down.
    const find_expected = () => wrapper.findAll('.ag-test-case').at(1)
        .find('[aria-label="Move down"]').element;
    await wait_until(wrapper, () => document.activeElement === find_expected());
    expect(document.activeElement).toBe(find_expected());
});

test('Focus falls back to move up when case moves to last position', async () => {
    sinon.stub(AGTestCase, 'update_order');
    let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
    let test_cases = [
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
        data_ut.make_ag_test_case(suite.pk),
    ];
    suite.ag_test_cases = test_cases.slice();
    let wrapper = managed_mount(AGTestSuitePanel, {
        props: {
            ag_test_suite: reactive(suite),
            active_ag_test_suite: null,
            active_ag_test_command: null,
            index: 0,
            suite_count: 1,
        },
        attachTo: document.body,
    });
    wrapper.find('.panel-toggle').trigger('click');
    await wrapper.vm.$nextTick();

    // [0]=suite Move down (disabled), [1]=case[0], [2]=case[1], [3]=case[2] (disabled)
    wrapper.findAll('[aria-label="Move down"]').at(2).trigger('click');
    // case[1] moves to DOM position 2 (last) among test cases,
    // so move-down is disabled — fallback to move-up.
    const find_expected = () => wrapper.findAll('.ag-test-case').at(2)
        .find('[aria-label="Move up"]').element;
    await wait_until(wrapper, () => document.activeElement === find_expected());
    expect(document.activeElement).toBe(find_expected());
});

describe('Drag and drop test cases order', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('Update test cases order', async () => {
        let order_stub = sinon.stub(AGTestCase, 'update_order');
        let suite = data_ut.make_ag_test_suite(data_ut.make_project(data_ut.make_course().pk).pk);
        let test_cases = [
            data_ut.make_ag_test_case(suite.pk),
            data_ut.make_ag_test_case(suite.pk),
            data_ut.make_ag_test_case(suite.pk),
        ];
        suite.ag_test_cases = test_cases.slice();
        let wrapper = managed_mount(AGTestSuitePanel, {
            props: {
                ag_test_suite: reactive(suite),
                active_ag_test_suite: null,
                active_ag_test_command: null,
                index: 0,
                suite_count: 1,
            }
        });
        await wrapper.find('.panel-toggle').trigger('click');

        const draggable = wrapper.findComponent({ref: 'ag_test_case_order'});
        draggable.vm.$emit('start');
        // Simulate vuedraggable mutating v-model on drop.
        suite.ag_test_cases.reverse();
        draggable.vm.$emit('change');
        await vi.runAllTimersAsync();

        expect(
            order_stub.calledOnceWith(suite.pk, [test_cases[2].pk, test_cases[1].pk, test_cases[0].pk])
        ).toBe(true);
    });
});
