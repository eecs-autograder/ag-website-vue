<template>
  <div class="typeahead-demo">
    <p class="typeahead-label"
      ><b>
        This Dropdown Typeahead instance deals with { state: string } objects
        and uses a scoped slot
      </b></p
    >
    <div class="control-width-1">
      <dropdown-typeahead
        placeholder_text="Enter a State"
        :choices="states"
        @item_selected="add_item_1($event)"
        :filter_fn="filter_fn_1"
      >
        <template #default="{ item }">
          <span> {{ item.state }}</span>
        </template>
        <template #no_matching_results="{ filter_text }">
          We couldn't find any states that contain: '{{ filter_text }}'
        </template>
      </dropdown-typeahead>
    </div>

    <div class="typeahead-1-selections">
      <h3> Chosen from Typeahead: </h3>
      <p v-for="(item, index) of chosen_items_1" :key="index">
        {{ item.state }}
      </p>
    </div>

    <p class="typeahead-label"
      ><b>
        This Dropdown Typeahead instance deals with { first_name: string,
        last_name: string } objects and uses a scoped slot</b
      ></p
    >
    <div class="control-width-2">
      <dropdown-typeahead
        placeholder_text="Enter a Character"
        :choices="strangers"
        @item_selected="add_item_2($event)"
        :filter_fn="stranger_things_filter_fn"
      >
        <template #default="{ item }">
          <span> {{ item.first_name }} {{ item.last_name }}</span>
        </template>
      </dropdown-typeahead>
    </div>

    <div class="typeahead-2-selections">
      <h3> Chosen from Typeahead: </h3>
      <p v-for="(item, index) of chosen_items_2" :key="index">
        {{ item.last_name }}, {{ item.first_name }}
      </p>
    </div>

    <p class="typeahead-label">
      <b>
        This Dropdown Typeahead instance deals with string objects <br />
        It uses a custom, unscoped style class for the typeahead text input.
        (The font size is intentionally small) <br />
        It uses the custom styling for dropdown menu items.<br />
        It also has a custom "No results" message.
      </b>
    </p>
    <div class="control-width-3">
      <dropdown-typeahead
        typeahead_class="custom-typeahead"
        placeholder_text="Enter a Season"
        :choices="seasons"
        @item_selected="add_item_3($event)"
        :filter_fn="seasons_filter_fn"
      >
        <template #no_matching_results> No Matching Results </template>
      </dropdown-typeahead>
    </div>

    <div class="typeahead-3-selections">
      <h3> Chosen from Typeahead: </h3>
      <p v-for="(item, index) of chosen_items_3" :key="index"> {{ item }} </p>
    </div>

    <div class="typeahead-example">
      <p class="typeahead-label">This one has an empty input array</p>
      <dropdown-typeahead
        placeholder_text="So empty"
        :choices="empty"
        :filter_fn="() => true"
      >
        <template #no_matching_results> Still empty </template>
      </dropdown-typeahead>
    </div>
  </div>
</template>

<script lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import DropdownTypeahead from "@/components/dropdown_typeahead.vue";
import { Ref, ref, defineComponent } from "vue";

export default defineComponent({
  name: "ModalDemo",
  components: {
    DropdownTypeahead,
  },
  setup() {
    const states = ref([
      {
        state: "MissouriMissouriMissouriMissouriMissouri",
      },
      {
        state: "Mississippi",
      },
      {
        state: "Minnesota",
      },
      {
        state: "Massachusetts",
      },
      {
        state: "Maine",
      },
      {
        state: "Montana",
      },
      {
        state: "Michigan",
      },
      {
        state: "Maryland",
      },
    ]);

    const chosen_items_1 = ref([]) as Ref<any[]>;

    const strangers = ref([
      {
        first_name: "Joyce",
        last_name: "Byers",
      },
      {
        first_name: "Will",
        last_name: "Byers",
      },
      {
        first_name: "Jonathan",
        last_name: "Byers",
      },
      {
        first_name: "Nancy",
        last_name: "Wheeler",
      },
      {
        first_name: "Mike",
        last_name: "Wheeler",
      },
      {
        first_name: "Steve",
        last_name: "Harrington",
      },
      {
        first_name: "Jim",
        last_name: "Hopper",
      },
    ]);

    const chosen_items_2 = ref([]) as Ref<any[]>;

    const seasons = ref([
      "FallFallFallFallFallFallFallFallFallFallFallFallFallFallFallFall",
      "Winter",
      "Spring",
      "Summer",
    ]);

    const chosen_items_3 = ref([]) as Ref<any[]>;

    const empty = ref([]);

    const add_item_1 = (item: object) => {
      chosen_items_1.value.push(item);
    };

    const filter_fn_1 = (
      item: {
        state: string;
      },
      filter_text: string,
    ) => {
      return item.state.indexOf(filter_text) >= 0;
    };

    const stranger_things_filter_fn = (
      item: {
        first_name: string;
        last_name: string;
      },
      filter_text: string,
    ) => {
      const full_name: string = item.first_name + " " + item.last_name;
      return full_name.indexOf(filter_text) >= 0;
    };

    const add_item_2 = (item: object) => {
      console.log(item);
      chosen_items_2.value.push(item);
    };

    const seasons_filter_fn = (item: string, filter_text: string) => {
      return item.indexOf(filter_text) >= 0;
    };

    const add_item_3 = (item: object) => {
      chosen_items_3.value.push(item);
    };

    return {
      states,
      chosen_items_1,
      strangers,
      chosen_items_2,
      seasons,
      chosen_items_3,
      empty,
      add_item_1,
      filter_fn_1,
      stranger_things_filter_fn,
      add_item_2,
      seasons_filter_fn,
      add_item_3,
    };
  },
});
</script>

<style lang="scss">
@use "sass:color";
@use "@/styles/colors.scss" as *;

.custom-typeahead {
  background-color: white;
  padding: 10px;
  border-radius: 3px;
  border: 1px solid plum;
  width: 200px;
  color: color.adjust(plum, $lightness: -50%);

  font-size: 4px;
}

.custom-typeahead::placeholder {
  color: color.adjust(plum, $lightness: -50%);
}
</style>
<style lang="scss" scoped>
.typeahead-demo {
  padding: 0 10px;
}

.typeahead-1-selections,
.typeahead-2-selections,
.typeahead-3-selections {
  margin: 30px 0 150px 0;
  padding: 30px;
  display: inline-block;
}

.typeahead-1-selections {
  background-color: darkseagreen;
}

.typeahead-2-selections {
  background-color: indianred;
}

.typeahead-3-selections {
  background-color: plum;
}

.typeahead-label {
  margin: 20px 0;
}

h3 {
  margin: 0;
}

p {
  margin: 10px 0;
}

.control-width-1 {
  width: 306.5px;
}

.control-width-2 {
  width: 50%;
  min-width: 300px;
}

.control-width-3 {
  width: 20%;
  min-width: 200px;
}

.typeahead-example {
  margin-bottom: 50px;
}
</style>
