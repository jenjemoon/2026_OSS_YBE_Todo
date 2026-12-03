import { useEffect, useRef } from "react";
import './AddTodoModal.css';

function AddTodoModal({isOpen, onClose}) {
    const dialogRef = useRef(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if(isOpen && !dialog.open) {
            dialog.showModal();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isOpen]);

    return(
        <dialog
            ref={dialogRef}
            className="add-todo-modal"
            aria-labelledby="add-todo-title"
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target !== event.currentTarget) return;

                const rect = 
            event.currentTarget.getBoundingClientRect();
                const clickedOutside = 
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom;

                if (clickedOutside) onClose();
            }}
            >
                <header className="add-todo-modal_header">
                    <h2 id="add-todo-title">새 할 일</h2>

                    <button
                        type="button"
                        className="add-todo-modal__close"
                        aria-label="새 할 일 창 닫기"
                        onClick={onClose}
                        autoFocus
                    >
                        x
                    </button>
                </header>

                <p>여기에 제목, 카테고리, 예상 시간 입력을 추가할 예정임.</p>
            </dialog>
    );
    
}

export default AddTodoModal;