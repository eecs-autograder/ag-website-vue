<template>
  <div>
    <div class="view-file-ex-1">
      <p>
        <b>
          View File content wraps when the width of the view file container is
          less than the length of the content.
        </b></p
      >
      <div class="border-box">
        <view-file :filename="filename_1" :file_contents="file_contents_1">
        </view-file>
      </div>
    </div>
    <div class="view-file-ex-2">
      <p>
        <b>
          View File allows for vertical scrolling when there are more lines than
          can fit in the height of the display.
        </b></p
      >
      <div class="border-box">
        <view-file
          :filename="filename_2"
          :file_contents="file_contents_2"
          :view_file_height="height_in"
        >
        </view-file>
      </div>
    </div>
    <div class="view-file-ex-3">
      <p> <b> File contents can be swapped out for different contents </b></p>
      <button id="swap-contents-button" @click="change_contents()">
        Change Contents (once)
      </button>
      <div class="border-box">
        <view-file
          :filename="filename_3"
          :file_contents="file_contents_3"
          view_file_height="95px"
        >
        </view-file>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import ViewFile from "@/components/view_file/view_file.vue";
import { ref, defineComponent } from "vue";

export default defineComponent({
  name: "ViewFileDemo",
  components: {
    ViewFile,
  },
  setup() {
    const height_in = ref("300px");

    const filename_1 = ref("long_lines.txt");

    const file_contents_1 = ref(
      Promise.resolve(
        "I watch two episodes of family fued back to back every " +
          "night. \nThey're supposed to pick the 5 7 or 9 most " +
          "probable answers from \na survey \nof 100 people. Like " +
          "if the show was called 'hey that's possible' the show \n" +
          "would be called Family Feud",
      ),
    );

    const filename_2 = ref("many_lines.txt");

    const file_contents_2 = ref(
      Promise.resolve(`#file-container {
    border: 0px solid lightgray;
    border-radius: 0px 0px 3px 3px;
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    width: 100%;
    border-left: 1px solid lightgray;
    border-bottom: 1px solid lightgray;
    border-right: 1px solid lightgray;
}

.continue-bar {
    background-color: white;
    height: 5px;
    width: 45px;
    border-radius: 0px;
}

#current-file {
    background-color: #E8EEFE;
}`),
    );

    const filename_3 = ref("Ice_Cream.cpp");

    const file_contents_3 = ref(Promise.resolve("Mint Chocolate Chip"));

    const alternate_file_contents_3 = ref(Promise.resolve("Blue Moon"));

    const change_contents = () => {
      file_contents_3.value = alternate_file_contents_3.value;
    };

    return {
      height_in,
      filename_1,
      file_contents_1,
      filename_2,
      file_contents_2,
      filename_3,
      file_contents_3,
      alternate_file_contents_3,
      change_contents,
    };
  },
});
</script>

<style lang="scss" scoped>
.view-file-ex-1 {
  width: 50%;
  margin: 20px;
}

.view-file-ex-2 {
  width: 600px;
  margin: 20px;
}

.view-file-ex-3 {
  width: 300px;
  margin: 20px;
}

.border-box {
  border: 1px solid lightgray;
  border-radius: 2px;
  font-weight: 300;
}

#swap-contents-button {
  background-color: #ace7c9;
  border-radius: 5px;
  color: black;
  cursor: pointer;
  font-size: 13px;
  font-weight: bold;
  margin: 10px 0 20px 0;
  outline: none;
  padding: 10px;
}
</style>
