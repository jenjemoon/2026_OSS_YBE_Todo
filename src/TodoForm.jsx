// 22400330 새로운 todo를 입력 - 데이터 : category, 예상시간, 할 일

import { useState } from 'react';

function TodoForm({ categories, addTodo, addnewCategory }) {
    const [inputText, setInputText] = useState('');
    const [category, setCategory] = useState('일반');
    const [estimatedTime, setEstimatedTime] = useState('');
    const [error, setError] = useState('');


    const submit = (e) => {
        e.preventDefault();

        if (inputText.trim() === '') {
            setError('Todo');
            return;
        }

        if (estimatedTime === '' || Number(estimatedTime) <= 0) {
            setError('Estimated time');
            return;
        }

        addTodo({
            text: inputText.trim(),
            category,
            estimatedTime: Number(estimatedTime)
        });

        setInputText('');
        setEstimatedTime('');
        setError('');
    };

//22400330백예원 - 카테고리 단순화를 위한 카테고리 수정 기능 제거 
    // const handleAddCategory = () => {
    //     const trimmedCategory = newCategory.trim();

    //     if (trimmedCategory === '' || categories.includes(trimmedCategory)) {
    //         return;
    //     }
    //     addnewCategory(trimmedCategory);
    //     setCategory(trimmedCategory);
    //     setNewCategory('');
    // };

return (
    <form onSubmit={submit}>
      <input
        type="text"
        value={inputText}
        onChange={(e) => {
          setInputText(e.target.value);
          setError('');
        }}
        placeholder="할 일을 작성하세요"
        maxLength={100}
      />
      <select
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {categories.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
{/*  백예원 - 카테고리 단순화를 위한 카테고리 입력 화면 제거 
      <input
        type="text"
        value={newCategory}
        onChange={(e) => setNewCategory(e.target.value)}
        placeholder="New category"
      /> */}

      <input
        type="number"
        min="1"
        value={estimatedTime}
        onChange={(e) => setEstimatedTime(e.target.value)}
        placeholder="Estimated Time (m)"
      />

      <button type="submit">Add</button>

      {error && <p className="error-message">{error}</p>}
    </form>
  );
}

export default TodoForm;