<template>
  <div class="handgrading">
    <div class="files" role="region" aria-label="Files to handgrade">
      <div
        class="has-wrong-submission"
        v-if="d_has_correct_submission !== null && !d_has_correct_submission"
      >
        <i class="fas fa-exclamation-triangle" aria-hidden="true"></i> The
        submission being handgraded is not the
        {{
          d_globals.current_project.ultimate_submission_policy ===
          UltimateSubmissionPolicy.most_recent
            ? "most recent"
            : "best"
        }}.
        <template v-if="readonly_handgrading_results">
          Please contact your course staff to resolve this.
        </template>
        <template v-else>
          You may want to reset this handgrading result.
        </template>
      </div>

      <code-theme-toggle
        class="code-theme-toggle-container"
      ></code-theme-toggle>
      <file-panel
        v-for="filename of d_handgrading_result.submitted_filenames"
        :key="filename"
        :handgrading_result="d_handgrading_result"
        :filename="filename"
        :enable_custom_comments="
          d_globals.user_roles.is_staff ||
          d_handgrading_result.handgrading_rubric.handgraders_can_leave_comments
        "
        :readonly_handgrading_results="readonly_handgrading_results"
      >
      </file-panel>

      <div
        v-if="!readonly_handgrading_results"
        class="danger-zone-container"
        role="region"
        aria-label="Reset handgrading result"
      >
        <div class="danger-text">Reset Handgrading Result</div>
        <button
          type="button"
          class="delete-button"
          data-testid="show_reset_handgrading_modal_button"
          @click="d_show_reset_handgrading_modal = true"
        >
          Reset
        </button>
      </div>

      <modal
        v-if="d_show_reset_handgrading_modal"
        @close="d_show_reset_handgrading_modal = false"
        ref="reset_handgrading_modal"
        size="large"
        :click_outside_to_close="!d_resetting"
        :include_closing_x="!d_resetting"
        aria_labelledby="reset-handgrading-modal-title"
        aria_describedby="reset-handgrading-modal-description"
        initial_focus="#reset-handgrading-modal-title"
      >
        <h2
          id="reset-handgrading-modal-title"
          class="modal-header"
          tabindex="-1"
          >Confirm Reset</h2
        >
        <div id="reset-handgrading-modal-description">
          Are you sure you want to reset handgrading for the current group?
        </div>

        <div class="modal-button-footer">
          <button
            type="button"
            class="red-button"
            data-testid="reset_handgrading_button"
            :disabled="d_resetting"
            @click="reset_handgrading"
          >
            Reset
          </button>
          <button
            type="button"
            class="white-button"
            :disabled="d_resetting"
            @click="d_show_reset_handgrading_modal = false"
          >
            Cancel
          </button>
          <APIErrors ref="reset_api_errors"></APIErrors>
        </div>
      </modal>
    </div>
    <div class="grading-sidebar">
      <div class="grading-sidebar-header">
        Score:
        <span class="score">
          {{ Math.max(0, d_handgrading_result.total_points) }}/{{
            d_handgrading_result.total_points_possible
          }}
        </span>
      </div>

      <div
        class="grading-sidebar-content"
        :class="{ 'readonly-mode': readonly_handgrading_results }"
      >
        <div id="adjust-points-container" v-if="can_adjust_points">
          <label class="label" for="adjust-points">Adjust Points</label>
          <validated-input
            @input_validity_changed="d_adjust_points_is_valid = $event"
            ref="adjust_points"
            input_id="adjust-points"
            :aria_required="true"
            :validators="[is_not_empty, is_integer]"
            :from_string_fn="string_to_num"
            v-model="d_handgrading_result.points_adjustment"
          >
            <template v-slot:suffix>
              <button
                type="button"
                id="save-adjust-points"
                class="green-button"
                :disabled="saving || !d_adjust_points_is_valid"
                @click="save_points_adjustment"
                >Save</button
              >
            </template>
          </validated-input>
        </div>

        <!-- Checkboxes -->
        <CollapsibleSection
          :include_caret="true"
          :use_v_if="false"
          :open_initially="true"
          section_id="handgrading-checkboxes"
        >
          <template #header>
            <h2 class="collapsible-section-header"> Checkboxes </h2>
          </template>
          <template #body>
            <template
              v-for="(result, index) of d_handgrading_result.criterion_results"
            >
              <div class="divider" v-if="index !== 0"></div>
              <label
                class="criterion"
                :class="{
                  'loading-cursor': saving,
                  'criterion-hover': !readonly_handgrading_results,
                  'grayed-out':
                    readonly_handgrading_results && !result.selected,
                }"
                :key="result.pk"
              >
                <span class="row">
                  <input
                    type="checkbox"
                    data-testid="criterion_checkbox"
                    :checked="result.selected"
                    @change="toggle_criterion(result)"
                    :disabled="readonly_handgrading_results"
                  />
                  <span class="short-description">
                    {{ result.criterion.short_description }}
                  </span>
                  <span class="points">
                    {{ result.criterion.points }}
                  </span>
                </span>
                <span
                  class="long-description"
                  v-if="result.criterion.long_description !== ''"
                >
                  {{ result.criterion.long_description }}
                </span>
              </label>
            </template>
          </template>
        </CollapsibleSection>

        <!-- Comments (and applied annotations) -->
        <CollapsibleSection
          :include_caret="true"
          :use_v_if="false"
          section_id="handgrading-comments"
          :open_initially="true"
        >
          <template #header>
            <h2 class="collapsible-section-header">Comments</h2>
          </template>
          <template #body>
            <div id="new-comment" v-if="can_leave_comments">
              <textarea
                class="input"
                v-model="d_new_comment_text"
                aria-label="Comment"
              ></textarea>
              <button type="button" class="blue-button" @click="add_comment"
                >Comment</button
              >
            </div>
            <div
              class="sidebar-section"
              v-show="
                d_handgrading_result.comments.length !== 0 ||
                d_handgrading_result.applied_annotations.length !== 0
              "
            >
              <!-- General comments -->
              <template v-for="(comment, index) of general_comments">
                <div class="divider" v-if="index !== 0"></div>
                <div
                  class="comment"
                  :class="{ 'loading-cursor': saving }"
                  :key="comment.pk"
                >
                  <div class="row">
                    <div class="short-description">{{ comment.text }}</div>
                    <button
                      type="button"
                      v-if="!readonly_handgrading_results && can_leave_comments"
                      class="unstyled-button"
                      aria-label="Delete comment"
                      @click="delete_comment(comment)"
                    >
                      <i class="delete fas fa-times" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              </template>
              <!-- inline comments/annotations -->
              <template
                v-for="(handgrading_comment, index) of handgrading_comments"
              >
                <div
                  class="divider"
                  v-if="index !== 0 || general_comments.length !== 0"
                ></div>
                <div
                  class="comment"
                  :class="{ 'loading-cursor': saving }"
                  :key="handgrading_comment.vue_key"
                >
                  <div class="row">
                    <div class="short-description">
                      {{ handgrading_comment.short_description }}
                      <span
                        class="deduction"
                        v-if="handgrading_comment.deduction !== 0"
                        >({{ handgrading_comment.deduction
                        }}<template
                          v-if="handgrading_comment.max_deduction !== null"
                          >/{{
                            handgrading_comment.max_deduction
                          }}
                          max</template
                        >)</span
                      >
                    </div>
                    <button
                      type="button"
                      class="unstyled-button"
                      v-if="
                        !readonly_handgrading_results &&
                        (can_leave_comments || !handgrading_comment.is_custom)
                      "
                      aria-label="Delete applied annotation"
                      @click="delete_comment(handgrading_comment)"
                    >
                      <i class="delete fas fa-times" aria-hidden="true"></i>
                    </button>
                  </div>
                  <div
                    class="long-description"
                    v-if="handgrading_comment.long_description !== ''"
                  >
                    {{ handgrading_comment.long_description }}
                  </div>
                  <div class="location">
                    {{ handgrading_comment.location.filename }}:{{
                      handgrading_comment.location.first_line + 1
                    }}<template
                      v-if="
                        handgrading_comment.location.first_line !==
                        handgrading_comment.location.last_line
                      "
                    >
                      -
                      {{ handgrading_comment.location.last_line + 1 }}</template
                    >
                  </div>
                </div>
              </template>
            </div>
          </template>
        </CollapsibleSection>

        <!-- Annotations -->
        <CollapsibleSection
          v-if="!readonly_handgrading_results"
          ref="annotation_reference"
          section_id="handgrading-annotations"
        >
          <template #header>
            <h2 class="collapsible-section-header">Annotations</h2>
          </template>
          <template #body>
            <template
              v-for="(annotation, index) of d_handgrading_result
                .handgrading_rubric.annotations"
            >
              <div class="divider" v-if="index !== 0"></div>

              <div class="annotation" :key="annotation.pk">
                <div class="row">
                  <div class="short-description">
                    {{ annotation.short_description }}
                  </div>
                  <div class="points">{{ annotation.deduction }}</div>
                </div>
                <div
                  class="long-description"
                  v-if="annotation.long_description !== ''"
                >
                  {{ annotation.long_description }}
                </div>
                <div
                  class="max-deduction"
                  v-if="annotation.max_deduction !== null"
                >
                  {{ annotation.max_deduction }} max total deduction
                </div>
              </div>
            </template>
          </template>
        </CollapsibleSection>
      </div>

      <div
        role="region"
        aria-label="Grading submission controls"
        class="grading-sidebar-footer"
        v-if="!readonly_handgrading_results"
      >
        <button
          type="button"
          id="prev-button"
          @click="$emit('prev_group')"
          class="footer-button footer-item"
          :disabled="saving || is_first"
        >
          <i class="fas fa-chevron-left" aria-hidden="true"></i>
          Prev
        </button>
        <div
          id="finished-grading-container"
          class="checkbox-input-container footer-item"
        >
          <label>
            <input
              type="checkbox"
              class="checkbox"
              id="finished-grading"
              :disabled="saving"
              @change="save_finished_grading"
              v-model="d_handgrading_result.finished_grading"
            />
            Done
          </label>
        </div>
        <button
          type="button"
          id="next-button"
          @click="$emit('next_group')"
          class="footer-button footer-item"
          :class="{ green: d_handgrading_result.finished_grading }"
          :disabled="saving || is_last"
        >
          {{ d_handgrading_result.finished_grading ? "Next" : "Skip" }}
          <i class="fas fa-chevron-right" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, Inject, Prop, Vue, Watch } from "vue-property-decorator";

import {
  Annotation,
  AppliedAnnotation,
  AppliedAnnotationObserver,
  Comment,
  CommentObserver,
  CriterionResult,
  HandgradingResult,
  UltimateSubmissionPolicy,
} from "ag-client-typescript";

import { GlobalData } from "@/app.vue";
import APIErrors from "@/components/api_errors.vue";
import CollapsibleSection from "@/components/CollapsibleSection.vue";
import Modal from "@/components/modal.vue";
import ValidatedInput from "@/components/validated_input.vue";
import CodeThemeToggle from "@/components/view_file/code_theme_toggle.vue";
import {
  handle_api_errors_async,
  handle_global_errors_async,
  make_error_handler_func,
} from "@/error_handling";
import { BeforeDestroy, Created } from "@/lifecycle";
import { deep_copy, toggle } from "@/utils";
import { is_integer, is_not_empty, string_to_num } from "@/validators";

import FilePanel from "./file_panel.vue";
import {
  handgrading_comment_factory,
  HandgradingComment,
} from "./handgrading_comment";

class ProcessingSemaphore {
  private count = 0;

  get processing() {
    return this.count !== 0;
  }

  async process<T>(body: () => Promise<T>) {
    try {
      this.count += 1;
      return await body();
    } finally {
      this.count -= 1;
    }
  }
}

@Component({
  components: {
    APIErrors,
    CodeThemeToggle,
    CollapsibleSection,
    FilePanel,
    Modal,
    ValidatedInput,
  },
})
export default class Handgrading
  extends Vue
  implements AppliedAnnotationObserver, CommentObserver, Created, BeforeDestroy
{
  @Inject({ from: "globals", default: new GlobalData() })
  globals!: GlobalData;
  d_globals = this.globals;

  @Prop({ required: true, type: HandgradingResult })
  handgrading_result!: HandgradingResult;

  // When true, editing handgrading results will be disabled.
  @Prop({ required: true, type: Boolean })
  readonly_handgrading_results!: boolean;

  // When true, the "prev" buttion will be disabled.
  @Prop({ default: false, type: Boolean })
  is_first!: boolean;

  // When true, the "skip/next" buttion will be disabled.
  @Prop({ default: false, type: Boolean })
  is_last!: boolean;

  d_handgrading_result: HandgradingResult | null = null;
  d_has_correct_submission: boolean | null = null;

  get saving() {
    return this.d_saving.processing;
  }
  d_saving = new ProcessingSemaphore();

  d_show_reset_handgrading_modal = false;
  d_resetting = false;

  d_criteria_collapsed = false;
  d_comments_collapsed = false;
  d_annotations_collapsed = true;

  d_new_comment_text = "";

  d_adjust_points_is_valid = true;

  readonly string_to_num = string_to_num;
  readonly is_integer = is_integer;
  readonly is_not_empty = is_not_empty;

  readonly UltimateSubmissionPolicy = UltimateSubmissionPolicy;

  created() {
    this.d_handgrading_result = deep_copy(
      this.handgrading_result,
      HandgradingResult,
    );
    AppliedAnnotation.subscribe(this);
    Comment.subscribe(this);
  }

  @handle_global_errors_async
  async mounted() {
    this.d_has_correct_submission =
      await this.d_handgrading_result!.has_correct_submission();
  }

  beforeDestroy() {
    AppliedAnnotation.unsubscribe(this);
    Comment.unsubscribe(this);
  }

  @Watch("handgrading_result")
  on_handgrading_result_changed(
    new_result: HandgradingResult,
    old_result: HandgradingResult,
  ) {
    this.d_handgrading_result = deep_copy(new_result, HandgradingResult);
  }

  toggle_criterion(criterion_result: CriterionResult) {
    if (this.saving || this.readonly_handgrading_results) {
      return;
    }
    return this.d_saving.process(async () => {
      criterion_result.selected = !criterion_result.selected;
      await criterion_result.save();
      let adjustment = criterion_result.criterion.points;
      if (!criterion_result.selected) {
        adjustment *= -1;
      }
      return this.update_score(adjustment);
    });
  }

  @handle_global_errors_async
  add_comment() {
    return this.d_saving.process(async () => {
      let comment = await Comment.create(this.d_handgrading_result!.pk, {
        text: this.d_new_comment_text,
      });
      this.d_handgrading_result!.comments.push(comment);
      this.d_new_comment_text = "";
    });
  }

  // Returns a list of AppliedAnnotations and Comments that have a location,
  // sorted by filename first, then by first line of the location.
  get handgrading_comments() {
    let comments = this.d_handgrading_result!.comments.filter(
      (comment) => comment.location !== null,
    ).map(handgrading_comment_factory);

    let applied_annotations =
      this.d_handgrading_result!.applied_annotations.map(
        handgrading_comment_factory,
      );

    return comments
      .concat(applied_annotations)
      .sort((first, second) => first.compare(second));
  }

  get general_comments() {
    return this.d_handgrading_result!.comments.filter(
      (comment) => comment.location === null,
    );
  }

  get can_leave_comments() {
    return (
      !this.readonly_handgrading_results &&
      (this.d_globals.user_roles.is_staff ||
        this.d_handgrading_result!.handgrading_rubric
          .handgraders_can_leave_comments)
    );
  }

  @handle_global_errors_async
  save_points_adjustment() {
    return this.d_saving.process(() => {
      return this.d_handgrading_result!.save_points_adjustment();
    });
  }

  @handle_global_errors_async
  save_finished_grading() {
    return this.d_saving.process(async () => {
      return this.d_handgrading_result!.save_finished_grading();
    });
  }

  get can_adjust_points() {
    return (
      !this.readonly_handgrading_results &&
      (this.d_globals.user_roles.is_staff ||
        this.d_handgrading_result!.handgrading_rubric
          .handgraders_can_adjust_points)
    );
  }

  @handle_global_errors_async
  delete_comment(comment: Comment | HandgradingComment) {
    if (this.saving) {
      // istanbul ignore next
      return Promise.resolve();
    }

    return this.d_saving.process(() => {
      return comment.delete();
    });
  }

  @handle_api_errors_async(make_error_handler_func("reset_api_errors"))
  reset_handgrading() {
    return toggle(this, "d_resetting", async () => {
      this.d_handgrading_result = await HandgradingResult.reset(
        this.d_handgrading_result!.group,
      );
      this.d_has_correct_submission = true;
      this.d_show_reset_handgrading_modal = false;
    });
  }

  unchecked_total_deduction_by_annotation_pk(annotation: Annotation) {
    return this.d_handgrading_result!.applied_annotations.filter(
      (result_annotation) => result_annotation.annotation.pk === annotation.pk,
    )
      .map((applied_annotation) => applied_annotation.annotation.deduction)
      .reduce((a, b) => a + b, 0);
  }

  limited_deduction_by_annotation_pk(
    unchecked_total_deduction: number,
    annotation: Annotation,
  ) {
    if (
      annotation.max_deduction !== null &&
      unchecked_total_deduction < annotation.max_deduction
    ) {
      return annotation.max_deduction;
    }
    return unchecked_total_deduction;
  }

  // Must call before applying change to this.d_handgrading_result.applied_annotations
  deduction_change(annotation: Annotation, unchecked_score_change: number) {
    const unchecked_deduction_before =
      this.unchecked_total_deduction_by_annotation_pk(annotation);
    const actual_deduction_before = this.limited_deduction_by_annotation_pk(
      unchecked_deduction_before,
      annotation,
    );
    const unchecked_deduction_after =
      unchecked_deduction_before + unchecked_score_change;
    const actual_deduction_after = this.limited_deduction_by_annotation_pk(
      unchecked_deduction_after,
      annotation,
    );
    return actual_deduction_after - actual_deduction_before;
  }

  update_applied_annotation_created(
    applied_annotation: AppliedAnnotation,
  ): void {
    if (
      applied_annotation.handgrading_result === this.d_handgrading_result!.pk
    ) {
      const score_change = this.deduction_change(
        applied_annotation.annotation,
        applied_annotation.annotation.deduction,
      );
      this.d_handgrading_result!.applied_annotations.push(applied_annotation);
      // tslint:disable-next-line no-floating-promises
      this.update_score(score_change);
    }
  }

  update_applied_annotation_deleted(
    applied_annotation: AppliedAnnotation,
  ): void {
    if (
      applied_annotation.handgrading_result === this.d_handgrading_result!.pk
    ) {
      const score_change = this.deduction_change(
        applied_annotation.annotation,
        -applied_annotation.annotation.deduction,
      );
      this.d_handgrading_result!.applied_annotations.splice(
        this.d_handgrading_result!.applied_annotations.findIndex(
          (item) => item.pk === applied_annotation.pk,
        ),
        1,
      );
      // tslint:disable-next-line no-floating-promises
      this.update_score(score_change);
    }
  }

  update_comment_created(comment: Comment): void {
    if (
      comment.handgrading_result === this.d_handgrading_result!.pk &&
      comment.location !== null
    ) {
      this.d_handgrading_result!.comments.push(comment);
    }
  }

  update_comment_deleted(comment: Comment): void {
    if (comment.handgrading_result === this.d_handgrading_result!.pk) {
      this.d_handgrading_result!.comments.splice(
        this.d_handgrading_result!.comments.findIndex(
          (item) => item.pk === comment.pk,
        ),
        1,
      );
    }
  }

  update_comment_changed(comment: Comment): void {}

  // If d_handgrading_result.finished_grading is false,
  // adds adjustment points to d_handgrading_result.total_points.
  // Otherwise, also d_handgrading_result
  update_score(adjustment: number) {
    return this.d_saving.process(async () => {
      // If this is marked as finished grading, we want observers to be
      // notified if the score changed (so we refresh).
      if (this.d_handgrading_result!.finished_grading) {
        await this.d_handgrading_result!.refresh();
      } else {
        this.d_handgrading_result!.total_points += adjustment;
      }
    });
  }
}
</script>

<style scoped lang="scss">
@import "@/styles/button_styles.scss";
@import "@/styles/colors.scss";
@import "@/styles/forms.scss";
@import "@/styles/modal.scss";
@import "@/styles/section_header.scss";

* {
  box-sizing: border-box;
  padding: 0;
  margin: 0;
}

.handgrading {
  display: flex;

  .code-theme-toggle-container {
    display: block;
    margin-left: auto;
    margin-top: 0.375rem;
    margin-right: 0.375rem;
  }
}

.files {
  flex-grow: 1;
}

.has-wrong-submission {
  .fa-exclamation-triangle {
    color: darken($light-yellow, 25%);
  }

  margin: 0.375rem;
}

.grading-sidebar {
  $sidebar-width: 275px;
  $header-height: 1.875rem;
  $footer-height: 1.75rem;

  min-width: $sidebar-width;
  max-width: $sidebar-width;
  background-color: lighten($pebble-dark, 10%);

  // Don't pad the top, or it will mess up the sticky caclulations.
  padding: 0 0.25rem;

  .grading-sidebar-header {
    position: sticky;
    top: 0;
    height: $header-height;

    padding: 0.375rem 0;

    font-size: 1.125rem;
    text-align: center;

    .score {
      font-weight: bold;
    }
  }

  .grading-sidebar-content {
    position: sticky;
    top: $header-height;
    overflow: auto;

    &:not(.readonly-mode) {
      height: calc(100vh - #{$header-height} - #{$footer-height});
      margin-bottom: $footer-height;
    }

    &.readonly-mode {
      height: calc(100vh - #{$header-height});
      margin-bottom: 0.25rem;
    }

    font-size: 0.875rem;

    .collapsible-section-header {
      font-size: 1rem;
      font-weight: bold;
      margin: 0.25rem 0;
    }

    .sidebar-section {
      border: 1px solid $pebble-dark;
    }
  }

  .grading-sidebar-footer {
    position: fixed;
    bottom: 0;
    right: 0;
    width: $sidebar-width;
    height: $footer-height;
    border: 1px solid lighten($pebble-dark, 10%);
    border-bottom: none;
    border-right: none;

    display: flex;

    .footer-item {
      &:hover:not([disabled]) {
        background-color: $pebble-light;
      }
    }

    #finished-grading-container {
      margin: 0;
      padding: 0.25rem 0.875rem;

      background-color: white;

      border: 1px solid lighten($pebble-dark, 10%);
      border-top: none;
      border-bottom: none;
    }

    .footer-button {
      flex-grow: 1;
      padding: 0.25rem 0.375rem;
      background-color: white;

      border: none;

      height: $footer-height;
      font-size: 1rem;
    }

    .green {
      background-color: lighten($green, 20%);
      &:hover:not([disabled]) {
        background-color: lighten($green, 15%);
      }
    }
  }
}

#adjust-points-container {
  padding: 0.25rem;
}

#save-adjust-points {
  padding: 0.25rem 0.375rem;
  margin-left: 0.25rem;
}

.criterion.grayed-out {
  opacity: 0.5;
}

.criterion-hover:not(.loading-cursor):hover {
  cursor: pointer;
  background-color: $light-blue;
}

.loading-cursor:hover {
  cursor: wait;
}

.criterion,
.annotation,
.comment {
  width: 100%;
  background-color: white;
  padding: 0.5rem;

  .row {
    display: flex;
    width: 100%;
  }

  .short-description {
    padding-right: 0.5rem;
  }

  .long-description {
    white-space: pre-wrap;
    font-size: 0.75rem;
    color: darken($stormy-gray-dark, 15%);
    padding: 0.125rem 0.25rem 0;
  }

  .points {
    margin-left: auto;
    color: $navy-blue;
  }
}

.criterion {
  display: flex;

  .row,
  .short-description,
  .points,
  .long-description {
    display: block;
  }
}

.annotation {
  .max-deduction {
    padding-top: 0.125rem;
    font-size: 0.875rem;
    font-weight: bold;
  }
}

#new-comment {
  margin-bottom: 0.375rem;

  .input {
    width: 100%;
    font-size: 0.875rem;
  }

  .blue-button {
    padding: 0.375rem 0.5rem;
  }
}

// Can be used for comments proper and applied annotations
.comment {
  .location {
    margin-top: 0.25rem;
    font-weight: bold;
    font-size: 0.875rem;
  }

  .deduction {
    padding-left: 0.25rem;
    color: darken($ocean-blue, 15%);
    font-weight: bold;
  }

  .short-description {
    white-space: pre-wrap;
  }

  .long-description {
    margin-top: 0.25rem;
  }

  .delete {
    margin-left: auto;
    padding: 1px;

    &:hover {
      color: $stormy-gray-dark;
    }
  }
}

.divider {
  border-top: 1px solid $gray-blue-1;
}

.danger-zone-container {
  margin: 4rem 0.375rem 0.375rem;
}
</style>
