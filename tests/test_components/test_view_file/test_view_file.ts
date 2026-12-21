import { reactive } from 'vue';
import { mount, Wrapper, WrapperArray } from '@vue/test-utils';

import * as ag_cli from 'ag-client-typescript';
import hljs, { AutoHighlightResult } from 'highlight.js';
import * as sinon from 'sinon';

import ContextMenuItem from '@/components/context_menu/context_menu_item.vue';
import ViewFile from '@/components/view_file/view_file.vue';

import * as data_ut from '@/tests/data_utils';
import { managed_mount } from '@/tests/setup';
import { compress_whitespace, new_wait_for_load, wait_until, set_data } from '@/tests/utils';
import ProgressBar from '@/components/progress_bar.vue';
import { vi } from 'vitest';


describe('ViewFile.vue', () => {
    let wrapper: Wrapper<ViewFile>;
    const filename = 'ke$ha_file.cpp';
    const content = Promise.resolve('line one\nline two');
    const height_in = "250px";

    beforeEach(async () => {
        wrapper = mount(ViewFile, {
            props: {
                filename: filename,
                file_contents: content,
                view_file_height: height_in
            }
        });
        expect(await new_wait_for_load(wrapper)).toBe(true);
    });

    test('ViewFile data set to values passed in by parent', async () => {
        let view_file_wrapper = wrapper.find('.view-file-component');
        expect(view_file_wrapper.element.style.height).toEqual('250px');
        expect(wrapper.vm.state.d_file_contents).toBe(await content);
    });

    test('File content and line numbers displayed in order', async () => {
        const line_numbers = wrapper.findAll('.line-number');
        expect(line_numbers.length).toEqual(2);
        expect(line_numbers.at(0).text()).toContain('1');
        expect(line_numbers.at(1).text()).toContain('2');

        const content_lines = wrapper.findAll('.line-of-file-content');
        expect(content_lines.length).toEqual(2);
        expect(content_lines.at(0).text()).toContain('line one');
        expect(content_lines.at(1).text()).toContain('line two');
    });

    test('The contents of a ViewFile component can change', async () => {
        let content_lines = wrapper.findAll('.line-of-file-content');
        expect(content_lines.length).toEqual(2);
        expect(content_lines.at(0).text()).toContain('line one');
        expect(content_lines.at(1).text()).toContain('line two');

        await wrapper.setProps({file_contents: Promise.resolve("Blue \nMoon")});
        expect(await new_wait_for_load(wrapper)).toBe(true);

        content_lines = wrapper.findAll('.line-of-file-content');
        expect(content_lines.length).toEqual(2);
        expect(content_lines.at(0).text()).toContain('Blue');
        expect(content_lines.at(1).text()).toContain('Moon');
    });

    test('File too large, user prompted before displaying', async () => {
        await wrapper.setProps({display_size_threshold: 2});
        expect(wrapper.findAll('.line-of-file-content').length).toEqual(0);
        expect(wrapper.find('.large-file-message').exists()).toBe(true);

        await wrapper.find('.large-file-message .orange-button').trigger('click');
        expect(wrapper.findAll('.line-of-file-content').length).toEqual(2);
        expect(wrapper.find('.large-file-message').exists()).toBe(false);

        // display anyway flag should be reset when content changes.
        await wrapper.setProps({file_contents: Promise.resolve('Some content')});
        expect(await new_wait_for_load(wrapper)).toBe(true);
        expect(wrapper.findAll('.line-of-file-content').length).toEqual(0);
        expect(wrapper.find('.large-file-message').exists()).toBe(true);
    });

    test('1000 lines initially rendered, show more button used', async () => {
        await wrapper.setProps(
            {file_contents: Promise.resolve(Array(2700).fill('spam').join('\n'))});
        expect(await new_wait_for_load(wrapper)).toBe(true);

        expect(wrapper.findAll('.line-of-file-content').length).toEqual(1000);

        await wrapper.find({ref: 'show_more_button'}).trigger('click');
        expect(wrapper.findAll('.line-of-file-content').length).toEqual(2000);

        await wrapper.find({ref: 'show_more_button'}).trigger('click');
        expect(wrapper.findAll('.line-of-file-content').length).toEqual(2700);

        expect(wrapper.find({ref: 'show_more_button'}).exists()).toBe(false);
    });

    test('Progress bar', async () => {
        wrapper.vm.state.d_loading = true;
        wrapper.setProps({progress: 42});

        await wrapper.vm.$nextTick();
        expect(wrapper.findComponent(ProgressBar).exists()).toBe(true);
        expect(wrapper.find('viewing-container').exists()).toBe(false);
    });

    test('File copies to clipboard', async () => {
        // Set mocks
        const write_text_mock = sinon.stub();
        Object.assign(navigator, {
            clipboard: {
                writeText: write_text_mock,
            },
        });

        // Init
        const file_text = 'Just keep <span class="dori">swimming,\nswimming,\nswimming!</span>';
        await wrapper.setProps({file_contents: Promise.resolve(file_text)});
        expect(await new_wait_for_load(wrapper)).toBe(true);

        // Test
        expect(wrapper.find('.copy-button-clickable').exists()).toBe(true);
        wrapper.find('.copy-button-clickable').trigger('click');
        await wrapper.vm.$nextTick();

        expect(write_text_mock.calledOnce).toBe(true);
        expect(write_text_mock.getCall(0).args[0]).toBe(file_text);

        expect(wrapper.vm.state.d_is_file_copying).toBe(true);
        await vi.runAllTimersAsync();
        expect(wrapper.vm.state.d_is_file_copying).toBe(false);
    });

    test('Code file copies unhighlighted code to clipboard', async () => {
        // Set mocks
        const write_text_mock = sinon.stub();
        Object.assign(navigator, {
            clipboard: {
                writeText: write_text_mock,
            },
        });

        // Init
        const file_text = 'Just keep <span class="dori">swimming,\nswimming,\nswimming!</span>';
        await wrapper.setProps({
            is_code_file: true,
            file_contents: Promise.resolve(file_text)
        });
        expect(await new_wait_for_load(wrapper)).toBe(true);

        // Test
        expect(wrapper.find('.copy-button-clickable').exists()).toBe(true);
        wrapper.find('.copy-button-clickable').trigger('click');
        await wrapper.vm.$nextTick();

        expect(write_text_mock.calledOnce).toBe(true);
        expect(write_text_mock.getCall(0).args[0]).toBe(file_text);

        expect(wrapper.vm.state.d_is_file_copying).toBe(true);
        await vi.runAllTimersAsync();
        expect(wrapper.vm.state.d_is_file_copying).toBe(false);
    });

    describe('Code file tests', () => {
        test('Code file has appropriate styling when displayed', async () => {
            await wrapper.setProps({is_code_file: true});

            expect(wrapper.find('.viewing-container').exists()).toBe(true);
            expect(wrapper.find('.viewing-container').classes()).toContain('hljs');

            const line_numbers = wrapper.findAll('.line-number');
            for (const line_number of line_numbers) {
                expect(line_number.classes()).toContain('line-number-code');
            }
        });

        test('Code content processed correctly with no mid-span newline', async () => {
            const hljs_stub = sinon.stub(hljs, 'highlightAuto');
            hljs_stub.returns({
                relevance: 1,
                value: 'Hello <span class="hljs-keyword">world</span>',
                illegal: false,
            });

            await wrapper.setProps({
                is_code_file: true,
                file_contents: Promise.resolve("Hello world")
            });
            expect(await new_wait_for_load(wrapper)).toBe(true);

            const content_lines = wrapper.findAll('.line-of-file-content');
            expect(content_lines.length).toEqual(1);
            expect(content_lines.at(0).html()).toContain(
                'Hello <span class="hljs-keyword">world</span>'
            );
        });

        test('Code content processed correctly with exactly one mid-span newline', async () => {
            const hljs_stub = sinon.stub(hljs, 'highlightAuto');
            hljs_stub.returns({
                relevance: 1,
                value: 'omg <span class="hljs-keyword">HELLO\nworld</span>',
                illegal: false,
            });

            await wrapper.setProps({
                is_code_file: true,
                file_contents: Promise.resolve("omg HELLO\nworld")
            });
            expect(await new_wait_for_load(wrapper)).toBe(true);

            const content_lines = wrapper.findAll('.line-of-file-content');
            expect(content_lines.length).toEqual(2);
            expect(content_lines.at(0).html()).toContain(
                'omg <span class="hljs-keyword">HELLO</span>'
            );
            expect(content_lines.at(1).html()).toContain(
                '<span class="hljs-keyword">world</span>'
            );
        });

        test('Code content processed correctly with multiple mid-span newlines', async () => {
            const hljs_stub = sinon.stub(hljs, 'highlightAuto');
            hljs_stub.returns({
                relevance: 1,
                value: 'You were the <span class="hljs-string">chosen one.\n' +
                'It was said you would destroy the Sith,\n' +
                'not join them.</span> Bring balance to the force...',
                illegal: false,
            });

            await wrapper.setProps({ is_code_file: true });
            await wrapper.setProps({
                file_contents: Promise.resolve(
                    'You were the chosen one.\n' +
                    'It was said you would destroy the Sith,\n' +
                    'not join them. Bring balance to the force...',
                )
            });
            expect(await new_wait_for_load(wrapper)).toBe(true);

            const content_lines = wrapper.findAll('.line-of-file-content');
            expect(content_lines.length).toEqual(3);
            expect(content_lines.at(0).html()).toContain(
                'You were the <span class="hljs-string">chosen one.</span>'
            );
            expect(content_lines.at(1).html()).toContain(
                '<span class="hljs-string">It was said you would destroy the Sith,</span>'
            );
            expect(content_lines.at(2).html()).toContain(
                '<span class="hljs-string">not join them.</span> Bring balance to the force...'
            );
        });
    });
});

describe('ViewFile handgrading tests', () => {
    let wrapper: Wrapper<ViewFile>;

    let content = Promise.resolve(Array(20).fill('line').join('\n'));
    let filename = 'an_file.txt';

    let rubric: ag_cli.HandgradingRubric;
    let annotation_no_long_description: ag_cli.Annotation;
    let annotation_with_long_description: ag_cli.Annotation;
    let result: ag_cli.HandgradingResult;
    let comment: ag_cli.Comment;
    let applied_annotation_no_long_description: ag_cli.AppliedAnnotation;
    let applied_annotation_with_long_description: ag_cli.AppliedAnnotation;

    beforeEach(async () => {
        let project = data_ut.make_project(data_ut.make_course().pk);
        rubric = data_ut.make_handgrading_rubric(project.pk);
        annotation_no_long_description = data_ut.make_annotation(rubric.pk, {
            short_description: 'I short description',
            long_description: '',
            deduction: -1,
            max_deduction: -2,
        });
        annotation_with_long_description = data_ut.make_annotation(rubric.pk, {
            short_description: 'I haz descriptions',
            long_description: 'Such descriptive longness',
            deduction: -4,
        });
        rubric.annotations = [annotation_no_long_description, annotation_with_long_description];

        let group = data_ut.make_group(project.pk);
        result = reactive(data_ut.make_handgrading_result(
            rubric, group.pk, data_ut.make_submission(group).pk)) as ag_cli.HandgradingResult;

        // The comment with no location should get filtered out
        data_ut.make_comment(result, null, 'No');
        comment = data_ut.make_comment(
            result, {filename: filename, first_line: 3, last_line: 5}, 'I am such very comment');
        applied_annotation_no_long_description = data_ut.make_applied_annotation(
            result, annotation_no_long_description,
            {filename: filename, first_line: 5, last_line: 5}
        );
        applied_annotation_with_long_description = data_ut.make_applied_annotation(
            result, annotation_with_long_description,
            {filename: filename, first_line: 10, last_line: 13}
        );

        wrapper = managed_mount(ViewFile, {
            props: {
                filename: filename,
                file_contents: content,
                handgrading_result: result,
                readonly_handgrading_results: false,
                enable_custom_comments: true,
            }
        });
        await wrapper.vm.$nextTick();
    });

    test('Commented lines highlighted', () => {
        let highlighted_line_indices = [
            3, 4, 5,
            10, 11, 12, 13
        ];
        expect(wrapper.findAll('.commented-line').length).toEqual(highlighted_line_indices.length);
        let code_lines = wrapper.findAll('[data-testid=code_line]');
        for (let index of highlighted_line_indices) {
            expect(code_lines.at(index).classes()).toEqual(['commented-line']);
        }
    });

    test('Comments and applied annotations displayed at last highlighted line', () => {
        let rows = wrapper.findAll('tr');
        let comment_wrapper = rows.at(6);
        expect(comment_wrapper.find('.comment-line-range').text()).toEqual('Lines 4 - 6');
        expect(comment_wrapper.find('.comment-message').text()).toEqual(comment.text);

        let no_long_description_wrapper = rows.at(7);
        expect(no_long_description_wrapper.find('.comment-line-range').text()).toEqual('Line 6');
        expect(
            compress_whitespace(no_long_description_wrapper.find('.comment-message').text())
        ).toEqual(
            annotation_no_long_description.short_description
            + ` (${annotation_no_long_description.deduction}`
            + `/${annotation_no_long_description.max_deduction} max)`
        );

        let with_long_description_wrapper = rows.at(16);
        expect(with_long_description_wrapper.find('.comment-line-range').text()).toEqual(
            'Lines 11 - 14'
        );
        expect(
            compress_whitespace(with_long_description_wrapper.find('.comment-message').text())
        ).toEqual(
            annotation_with_long_description.short_description
            + ` (${annotation_with_long_description.deduction})`
        );
    });

    test('Hovered comment highlighted differently', async () => {
        let code_lines = wrapper.findAll('[data-testid=code_line]');
        let single_line_comment = wrapper.findAll('.comment').at(1);
        await single_line_comment.trigger('mouseenter');
        expect(code_lines.at(5).classes()).toContain('hovered-comment-line');
        await single_line_comment.trigger('mouseleave');
        expect(code_lines.at(5).classes()).not.toContain('hovered-comment-line');
    });

    test('Code lines describe keyboard shortcuts', async () => {
        let attached = managed_mount(ViewFile, {
            props: {
                filename: filename,
                file_contents: content,
                handgrading_result: result,
                readonly_handgrading_results: false,
                enable_custom_comments: true,
            },
            attachTo: document.body,
        });
        expect(await new_wait_for_load(attached)).toBe(true);

        let code_line = attached.findAll('[data-testid=code_line]').at(0);
        expect(code_line.element).toHaveAccessibleDescription(
            expect.stringContaining('add feedback'));
        expect(code_line.element).toHaveAccessibleDescription(
            expect.stringContaining('select lines'));
        expect(code_line.element).not.toHaveAccessibleDescription(
            expect.stringContaining('cancel'));

        await code_line.trigger('keydown.down', {shiftKey: true});
        expect(code_line.element).toHaveAccessibleDescription(
            expect.stringContaining('cancel'));

        await attached.setProps({readonly_handgrading_results: true});
        expect(code_line.element).not.toHaveAccessibleDescription();
    });

    describe('Add applied annotation tests', () => {
        let create_stub: sinon.SinonStub;

        function make_create_result(first_line: number, last_line: number) {
            return data_ut.make_applied_annotation(
                result,
                annotation_no_long_description,
                {
                    filename: filename,
                    first_line: first_line,
                    last_line: last_line,
                },
                false
            );
        }

        beforeEach(() => {
            create_stub = sinon.stub(
                ag_cli.AppliedAnnotation, 'create').rejects(new Error('Stub me'));
        });

        test('Add new single-line applied annotation', async () => {
            expect(wrapper.findAll('.comment').length).toEqual(3);
            let new_applied_annotation = make_create_result(0, 0);
            create_stub.resolves(new_applied_annotation);

            let code_lines = wrapper.findAll('[data-testid=code_line]');
            code_lines.at(0).trigger('mousedown');
            code_lines.at(0).trigger('mouseup');

            await wrapper.vm.$nextTick();

            wrapper.findAll('[role=menuitem]').at(0).trigger('click');
            expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);

            expect(create_stub.calledOnce).toBe(true);
            expect(create_stub.calledOnceWith(
                result.pk,
                {
                    annotation: annotation_no_long_description.pk,
                    location: {
                        first_line: 0,
                        last_line: 0,
                        filename: filename,
                    }
                }
            )).toBe(true);

            // Modifying the object we passed in should work because
            // view file should not by copying or modifying the object.
            result.applied_annotations.push(new_applied_annotation);
            await wrapper.vm.$nextTick();
            expect(wrapper.findAll('.comment').length).toEqual(4);
            expect(wrapper.findAll('.comment').at(0).find('.comment-message').text()).toContain(
                annotation_no_long_description.short_description
            );

            expect(
                wrapper.findComponent({ref: 'handgrading_context_menu'}).element
            ).not.toBeVisible();
            expect(wrapper.vm.d_selector).toBeNull();
        });

        test('Add new multi-line-annotation', async () => {
            expect(wrapper.findAll('.comment').length).toEqual(3);

            let new_applied_annotation = make_create_result(0, 2);
            create_stub.resolves(new_applied_annotation);

            let code_lines = wrapper.findAll('[data-testid=code_line]');
            code_lines.at(1).trigger('mousedown');
            code_lines.at(1).trigger('mouseenter');
            code_lines.at(2).trigger('mouseenter');
            code_lines.at(2).trigger('mouseup');

            await wrapper.vm.$nextTick();

            wrapper.findAll('[role=menuitem]').at(0).trigger('click');
            expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);

            expect(create_stub.calledOnce).toBe(true);
            expect(create_stub.calledOnceWith(
                result.pk,
                {
                    annotation: annotation_no_long_description.pk,
                    location: {
                        first_line: 1,
                        last_line: 2,
                        filename: filename,
                    }
                }
            )).toBe(true);

            wrapper.vm.handgrading_result!.applied_annotations.push(new_applied_annotation);
            await wrapper.vm.$nextTick();
            expect(wrapper.findAll('.comment').length).toEqual(4);
            expect(wrapper.findAll('.comment').at(0).find('.comment-message').text()).toContain(
                annotation_no_long_description.short_description
            );

            expect(
                wrapper.findComponent({ref: 'handgrading_context_menu'}).element
            ).not.toBeVisible();
            expect(wrapper.vm.d_selector).toBeNull();
        });

        test("Select lines up with mouse", () => {
            // Skipping is possible
            return do_mouse_selection_test([10, 9, 6], 6, 10);
        });

        test("Select lines down with mouse", () => {
            // Skipping is possible
            return do_mouse_selection_test([11, 15, 16, 17], 11, 17);
        });

        test("Selection grow and shrink up with mouse", () => {
            return do_mouse_selection_test([3, 2, 1, 2], 2, 3);
        });

        test("Selection grow and shrink down with mouse", () => {
            return do_mouse_selection_test([3, 4, 5, 4], 3, 4);
        });


        test("Selection up then down with mouse", () => {
            return do_mouse_selection_test([10, 9, 8, 9, 10, 11, 12], 10, 12);
        });

        test("Selection down then up with mouse", () => {
            return do_mouse_selection_test([11, 12, 13, 12, 11, 10, 9, 8], 8, 11);
        });

        test("Select lines up with keyboard", () => {
            return do_keyboard_selection_test(10, ['up', 'up', 'up'], 7, 10);
        });

        test("Select lines down with keyboard", () => {
            return do_keyboard_selection_test(10, ['down', 'down'], 10, 12);
        });

        test("Selection grow and shrink up with keyboard", () => {
            return do_keyboard_selection_test(15, ['up', 'up', 'down'], 14, 15);
        });

        test("Selection grow and shrink down with keyboard", () => {
            return do_keyboard_selection_test(6, ['down', 'down', 'down', 'up'], 6, 8);
        });

        test("Selection up then down with keyboard", () => {
            return do_keyboard_selection_test(10, ['up', 'down', 'down'], 10, 11);
        });

        test("Selection down then up with keyboard", () => {
            return do_keyboard_selection_test(12, ['down', 'down', 'up', 'up', 'up'], 11, 12);
        });

        test("Selection doesn't go below line zero with keyboard", () => {
            return do_keyboard_selection_test(1, ['up', 'up', 'up'], 0, 1);
        });

        test("Selection doesn't go past last line line with keyboard", () => {
            return do_keyboard_selection_test(18, ['down', 'down', 'down'], 18, 19);
        });

        async function do_mouse_selection_test(
            // First line gets mousedown, then remaining lines
            // get mouseenter, then last line gets mouseup
            line_sequence: number[],
            expected_first_line_index: number,
            expected_last_line_index: number,
        ) {
            let new_applied_annotation = make_create_result(0, 2);
            create_stub.resolves(new_applied_annotation);

            let code_lines = wrapper.findAll('[data-testid=code_line]');
            await code_lines.at(line_sequence[0]).trigger('mousedown');
            for (let i = 1; i < line_sequence.length; i++) {
                await code_lines.at(line_sequence[i]).trigger('mouseenter');
            }
            await code_lines.at(line_sequence[line_sequence.length - 1]).trigger('mouseup');

            await wrapper.vm.$nextTick();

            wrapper.findAll('[role=menuitem]').at(0).trigger('click');
            expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);

            expect(create_stub.calledOnce).toBe(true);
            expect(
                create_stub.getCalls()[0].args[1].location.first_line
            ).toEqual(expected_first_line_index);
            expect(
                create_stub.getCalls()[0].args[1].location.last_line
            ).toEqual(expected_last_line_index);
            expect(create_stub.calledOnceWith(
                result.pk,
                {
                    annotation: annotation_no_long_description.pk,
                    location: {
                        first_line: expected_first_line_index,
                        last_line: expected_last_line_index,
                        filename: filename,
                    }
                }
            )).toBe(true);
        }

        async function do_keyboard_selection_test(
            initial_focus_index: number,
            key_sequence: ('up' | 'down')[],
            expected_first_line_index: number,
            expected_last_line_index: number,
        ) {
            let new_applied_annotation = make_create_result(0, 2);
            create_stub.resolves(new_applied_annotation);

            let code_lines = wrapper.findAll('[data-testid=code_line]');
            await code_lines.at(initial_focus_index).trigger('focus');
            for (const key of key_sequence) {
                await code_lines.at(initial_focus_index).trigger('keydown.' + key, {shiftKey: true});
            }
            await code_lines.at(initial_focus_index).trigger('keydown.enter');

            await wrapper.vm.$nextTick();

            wrapper.findAll('[role=menuitem]').at(0).trigger('click');
            expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);

            expect(create_stub.calledOnce).toBe(true);
            expect(
                create_stub.getCalls()[0].args[1].location.first_line
            ).toEqual(expected_first_line_index);
            expect(
                create_stub.getCalls()[0].args[1].location.last_line
            ).toEqual(expected_last_line_index);
            expect(create_stub.calledOnceWith(
                result.pk,
                {
                    annotation: annotation_no_long_description.pk,
                    location: {
                        first_line: expected_first_line_index,
                        last_line: expected_last_line_index,
                        filename: filename,
                    }
                }
            )).toBe(true);
        }
    });

    test('Custom comments enabled', async () => {
        expect(wrapper.vm.enable_custom_comments).toBe(true);
        expect(wrapper.findAll('.comment').length).toEqual(3);
        expect(wrapper.findAll('.delete').length).toEqual(3);

        let text = 'I am such a very comment indeed';
        let new_comment = data_ut.make_comment(
            result,
            {
                filename: filename,
                first_line: 2,
                last_line: 2,
            },
            text,
            false
        );
        let create_stub = sinon.stub(ag_cli.Comment, 'create').resolves(new_comment);

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        code_lines.at(0).trigger('mousedown');
        code_lines.at(0).trigger('mouseup');
        await wrapper.vm.$nextTick();

        wrapper.findAll('[role=menuitem]').at(2).trigger('click');
        await wrapper.vm.$nextTick();

        wrapper.find({ref: 'comment_text'}).setValue(text);
        wrapper.find('.modal .green-button').trigger('click');

        expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);
        expect(wrapper.find('.modal').exists()).toBe(false);

        expect(create_stub.calledOnce).toBe(true);
        expect(create_stub.calledOnceWith(
            result.pk,
            {
                text: text,
                location: {
                    first_line: 0,
                    last_line: 0,
                    filename: filename,
                }
            }
        )).toBe(true);

        wrapper.vm.handgrading_result!.comments.push(new_comment);
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.comment').length).toEqual(4);
        expect(wrapper.findAll('.comment').at(0).find('.comment-message').text()).toContain(
            text
        );
    });

    test('Custom comments disabled', async () => {
        wrapper.setProps({enable_custom_comments: false});
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.delete').length).toEqual(2);
        // Custom comments should NOT be deletable, but applied annotations
        // should be
        expect(wrapper.findAll('.comment').at(0).find('.delete').exists()).toBe(false);
        expect(wrapper.findAll('.comment').at(1).find('.delete').exists()).toBe(true);
        expect(wrapper.findAll('.comment').at(2).find('.delete').exists()).toBe(true);

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        code_lines.at(0).trigger('mousedown');
        code_lines.at(0).trigger('mouseup');
        await wrapper.vm.$nextTick();

        expect(wrapper.findAllComponents(ContextMenuItem).length).toEqual(2);
    });

    test('Delete applied annotation', async () => {
        expect(wrapper.findAll('.comment').length).toEqual(3);

        let delete_stub = sinon.stub(applied_annotation_with_long_description, 'delete');
        wrapper.findAll('.delete').at(2).trigger('click');
        expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);
        expect(delete_stub.calledOnce).toBe(true);

        wrapper.vm.handgrading_result!.applied_annotations.pop();
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.comment').length).toEqual(2);
    });

    test('Delete comment', async () => {
        expect(wrapper.findAll('.comment').length).toEqual(3);

        let delete_stub = sinon.stub(comment, 'delete');
        wrapper.findAll('.delete').at(0).trigger('click');
        expect(await wait_until(wrapper, w => !w.vm.state.d_saving)).toBe(true);
        expect(delete_stub.calledOnce).toBe(true);

        wrapper.vm.handgrading_result!.comments.pop();
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.comment').length).toEqual(2);
    });

    test('Readonly mode', async () => {
        wrapper.setProps({readonly_handgrading_results: true});
        await wrapper.vm.$nextTick();
        expect(wrapper.findAll('.delete').length).toEqual(0);
        expect(wrapper.vm.d_selector).toBeNull();

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        code_lines.at(0).trigger('mousedown');
        code_lines.at(1).trigger('mouseenter');
        code_lines.at(2).trigger('mouseenter');
        code_lines.at(2).trigger('mouseup');

        expect(wrapper.vm.d_selector).toBeNull();
    });

    test('Highlighting events ignored while saving', async () => {
        await set_data(wrapper, {d_saving: true});
        expect(wrapper.vm.d_selector).toBeNull();

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        await code_lines.at(0).trigger('mousedown');
        await code_lines.at(1).trigger('mouseenter');
        await code_lines.at(2).trigger('mouseenter');
        await code_lines.at(2).trigger('mouseup');

        expect(wrapper.vm.d_selector).toBeNull();
    });

    test('Deletion disabled while saving', async () => {
        set_data(wrapper, {state: {d_saving: true}});
        await wrapper.vm.$nextTick();
        let delete_stubs = [
            sinon.stub(comment, 'delete'),
            sinon.stub(applied_annotation_with_long_description, 'delete'),
            sinon.stub(applied_annotation_no_long_description, 'delete'),
        ];

        for (let delete_button of wrapper.findAll('.delete')) {
            delete_button.trigger('click');
            await wrapper.vm.$nextTick();
        }

        for (let stub of delete_stubs) {
            expect(stub.callCount).toEqual(0);
        }
    });

    test('Highlighting events ignored while handgrading disabled', async () => {
        await wrapper.setProps({handgrading_result: undefined});

        expect(wrapper.findAll('.delete').length).toEqual(0);
        expect(wrapper.vm.d_selector).toBeNull();

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        await code_lines.at(0).trigger('mousedown');
        await code_lines.at(1).trigger('mouseenter');
        await code_lines.at(2).trigger('mouseenter');
        await code_lines.at(2).trigger('mouseup');

        expect(wrapper.vm.d_selector).toBeNull();
    });

    test('No annotations, custom comments not allowed', async () => {
        result.handgrading_rubric.annotations = [];
        wrapper = managed_mount(ViewFile, {
            props: {
                filename: filename,
                file_contents: content,
                handgrading_result: result,
                readonly_handgrading_results: false,
                enable_custom_comments: false,
            }
        });
        expect(await new_wait_for_load(wrapper)).toBe(true);

        let code_lines = wrapper.findAll('[data-testid=code_line]');
        await code_lines.at(0).trigger('mousedown');
        await code_lines.at(0).trigger('mouseup');
        await wrapper.vm.$nextTick();

        expect(wrapper.findComponent({ref: 'handgrading_context_menu'}).isVisible()).toBe(true);
        expect(wrapper.findComponent({ref: 'handgrading_context_menu'}).text()).toEqual('');
    });
});
