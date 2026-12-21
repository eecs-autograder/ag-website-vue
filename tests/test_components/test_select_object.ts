import Vue, { defineComponent } from 'vue';

import { mount, Wrapper } from '@vue/test-utils';

import SelectObject from '@/components/select_object.vue';

import { managed_mount } from '@/tests/setup';
import { emitted, expect_html_element_has_value, set_data } from '@/tests/utils';

interface Thing {
    id: number;
    name: string;
}

let things = [
    {id: 1, name: 'Thing 1'},
    {id: 4, name: 'Thing 2'},
    {id: 2, name: 'Thing 3'},
    {id: 3, name: 'Thing 4'},
];

describe('select-object tests', () => {
    let wrapper: Wrapper<Vue>;

    beforeEach(() => {
        wrapper = managed_mount(SelectObject, {
            props: {
                modelValue: things[1],
                items: things,
                id_field: 'id'
            }
        });
    });

    test('Initial value', () => {
        let options = wrapper.findAll('option');
        expect(options.length).toBe(things.length);
        things.forEach((thing, index) => {
            expect(options.at(index).attributes('value')).toEqual(thing.id.toString());
        });
        expect_html_element_has_value(wrapper.find('select'), things[1].id.toString());
    });

    test('Input value changed', async () => {
        expect_html_element_has_value(wrapper.find('select'), things[1].id.toString());

        await wrapper.setProps({modelValue: things[0]});
        expect_html_element_has_value(wrapper.find('select'), things[0].id.toString());
    });

    test('Items list changed', async () => {
        let new_things = [
            {id: 5, name: 'Thing 5'},
            {id: 6, name: 'Thing 6'},
        ];
        await wrapper.setProps({items: new_things, modelValue: new_things[1]});

        expect(wrapper.findAll('option').length).toBe(2);
        expect_html_element_has_value(wrapper.find('select'), new_things[1].id.toString());
    });

    test('New option selected', async () => {
        await wrapper.findAll('option').at(3).setValue();
        expect_html_element_has_value(wrapper.find('select'), things[3].id.toString());
        expect(emitted(wrapper, 'update:modelValue')[0][0]).toEqual(things[3]);
    });
});

test('Override body slot, no initial value', () => {
    let wrapper = managed_mount(SelectObject, {
        props: {
            items: things,
            id_field: 'id'
        },
        slots: {
            default: '<option selected disabled>-- Select plz --</option>'
        }
    });

    expect(wrapper.findAll('option').length).toBe(things.length + 1);
    expect(wrapper.findAll('option').at(0).element).toHaveAttribute('selected');
    expect(wrapper.findAll('option').at(1).element).not.toHaveAttribute('selected');
    expect(wrapper.findAll('option').at(3).element).not.toHaveAttribute('selected');
});

test('Null option', async () => {
    let wrapper = managed_mount(SelectObject, {
        props: {
            items: things,
            id_field: 'id',
            modelValue: null,
        },
        slots: {
            default: '<option :value="null">-- None --</option>'
        }
    });

    expect(wrapper.find<HTMLSelectElement>('select').element.selectedIndex).toEqual(0);

    await wrapper.setProps({modelValue: things[1]});
    expect(wrapper.findAll('option').length).toBe(things.length + 1);
    expect(wrapper.findAll('option').at(0).element).not.toHaveAttribute('selected');
    expect_html_element_has_value(wrapper.find('select'), things[1].id.toString());

    await wrapper.setProps({modelValue: null});
    expect(wrapper.find<HTMLSelectElement>('select').element.selectedIndex).toEqual(0);
});

test('Default option-text slot', () => {
    let wrapper = managed_mount(SelectObject, {
        props: {
            modelValue: things[1],
            items: things,
            id_field: 'id'
        }
    });

    for (let [index, thing] of things.entries()) {
        expect(wrapper.findAll('option').at(index).text()).toEqual(thing.id.toString());
    }
});

test('Override option-text slot', () => {
    let wrapper = managed_mount(SelectObject, {
        props: {
            modelValue: things[1],
            items: things,
            id_field: 'id'
        },
        slots: {
            "option-text": '<template #option-text="{ item }">{{ item.name }}</template>'
        }
    });

    for (let [index, thing] of things.entries()) {
        expect(wrapper.findAll('option').at(index).text()).toEqual(thing.name.toString());
    }
});


test('v-model usage', async () => {
    const WrapperComponent = defineComponent({
template: `<select-object :items="things"
                                  id_field="id"
                                  v-model="selected"></select-object>
        `,
        components: {
            'select-object': SelectObject
        },
data() { return {
things: things,
selected: things[1]
}; },
});

    let wrapper = mount(WrapperComponent);
    let select_object = wrapper.findComponent(SelectObject);
    expect_html_element_has_value(select_object.find('select'), things[1].id.toString());

    await set_data(wrapper, {selected: things[2]}, false);
    expect_html_element_has_value(select_object.find('select'), things[2].id.toString());

    await select_object.findAll('option').at(0).setValue();
    expect(wrapper.vm.selected).toEqual(things[0]);
});

test('Initially selected disabled option', async () => {
    let wrapper = managed_mount(SelectObject, {
        props: {
            items: things,
            id_field: 'id',
        },
        slots: {
            default: '<option selected disabled :value="null">-- Select plz --</option>'
        }
    });

    expect(wrapper.find<HTMLSelectElement>('select').element.selectedIndex).toEqual(0);
    expect(wrapper.findAll('option').at(0).element).toHaveAttribute('selected');
});
