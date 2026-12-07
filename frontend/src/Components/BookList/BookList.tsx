import type { RefObject } from "react"
import BookCard from "../BookCard/BookCard"
import type { Book } from "../../utils/openLibrary"
import "./BookList.css"

interface BookListProps {
    books: Book[];
    loadMoreRef: RefObject<HTMLDivElement | null>;
    isFavorite: (bookId: string) => boolean;
    toggleFavorite: (book: Book) => void;
}

export default function BookList({books, loadMoreRef, isFavorite, toggleFavorite}: BookListProps){
    return (
        <>
            <div className="allBooksContainer">
                {books.map((book) => (
                    <BookCard
                        key={book.id}
                        book={book}
                        isFavorite={isFavorite(book.id)}
                        toggleFavorite={toggleFavorite}
                    />
                ))}
            </div>
            <div className="sentinel" ref={loadMoreRef}></div>
        </>
    )
}
