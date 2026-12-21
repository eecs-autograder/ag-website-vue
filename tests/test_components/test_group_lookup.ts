import { RouteLocationNormalizedLoaded as Route, Router } from 'vue-router';

import { Wrapper } from '@vue/test-utils';

import * as ag_cli from 'ag-client-typescript';
import * as sinon from 'sinon';

import DropdownTypeahead from '@/components/dropdown_typeahead.vue';
import GroupLookup from '@/components/group_lookup.vue';

import * as data_ut from '@/tests/data_utils';
import { managed_mount, provide_router } from '@/tests/setup';
import { emitted } from '@/tests/utils';


let groups: ag_cli.Group[];
let router_replace: sinon.SinonStub;

beforeEach(() => {
    let project = data_ut.make_project(data_ut.make_course().pk);
    groups = [
        data_ut.make_group(project.pk),
        data_ut.make_group(project.pk),
        data_ut.make_group(project.pk, 1, {member_names: ['filterme1']}),
        data_ut.make_group(project.pk, 2, {member_names: ['userrr', 'filtermee2']}),
        data_ut.make_group(project.pk),
    ];
    router_replace = sinon.stub().resolves();
});

describe('GroupLookup tests', () => {
    let wrapper: Wrapper<GroupLookup>;
    let component: GroupLookup;

    beforeEach(() => {
        wrapper = managed_mount(GroupLookup, {
            props: {
                groups: groups
            },
            global: { provide: provide_router(get_router_mocks()) },
        });
        component = wrapper.vm;
    });

    afterEach(() => {
        if (wrapper.exists()) {
            wrapper.unmount();
        }
    });

    test('filter text matches username (case_insensitive)', async () => {
        await component.$nextTick();

        let dropdown_typeahead
            = <DropdownTypeahead> wrapper.findComponent({ref: 'group_typeahead'}).vm;
        expect(dropdown_typeahead.choices).toEqual(groups);

        dropdown_typeahead.filter_text = "ILTERm";
        await component.$nextTick();

        expect(dropdown_typeahead.filtered_choices.length).toEqual(2);
        expect(dropdown_typeahead.filtered_choices[0]).toEqual(groups[2]);
        expect(dropdown_typeahead.filtered_choices[1]).toEqual(groups[3]);
    });

    test('When a group is selected from the typeahead, an event is emitted', () => {
        let dropdown_typeahead
            = <DropdownTypeahead> wrapper.findComponent({ref: 'group_typeahead'}).vm;
        expect(dropdown_typeahead.choices).toEqual(groups);

        dropdown_typeahead.$emit('item_selected', groups[3]);

        expect(emitted(wrapper, 'update_group_selected').length).toEqual(1);
        expect(emitted(wrapper, 'update_group_selected')[0][0]).toEqual(groups[3]);
        check_replace_call(groups[3].pk);
    });
});

test('Group selected initially from query param', () => {
    let wrapper = managed_mount(GroupLookup, {
        props: {
            groups: groups,
            initialize_from_url: true,
        },
        global: { provide: provide_router(get_router_mocks(groups[2].pk)) },
    });
    expect(emitted(wrapper, 'update_group_selected').length).toEqual(1);
    expect(emitted(wrapper, 'update_group_selected')[0][0]).toEqual(groups[2]);
    check_replace_call(groups[2].pk);
});

test('Group not selected from query param by default', async () => {
    let wrapper = managed_mount(GroupLookup, {
        props: {
            groups: groups,
            initialize_from_url: false,
        },
        global: { provide: provide_router(get_router_mocks(groups[2].pk)) },
    });
    expect(wrapper.emitted('update_group_selected')).toBeUndefined();
    expect(router_replace.notCalled).toBe(true);
});

function get_router_mocks(group_pk?: number) {
    const route = <Route> <unknown> {
        query: {other_param: 'other_param'}
    };
    if (group_pk !== undefined) {
        route.query.current_student_lookup = group_pk.toString()
    }
    return {
        route,
        router: <Router> <unknown> {
            replace: router_replace,
            afterEach: () => {},
            get currentRoute() {
                return route;
            },
        }
    };
}

function check_replace_call(expected_group_pk: number, call_index = 0) {
    expect(router_replace.getCall(0).args).toEqual([{
        query: {
            other_param: 'other_param',
            current_student_lookup: expected_group_pk.toString()
        }
    }]);
}
