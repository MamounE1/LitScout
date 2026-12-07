import "./SearchBar.css"
import { Search } from "lucide-react"

interface SearchBarProps {
    text: string;
    setText: (text: string) => void;
    onSearch: () => void;
}

export default function SearchBar({text, setText, onSearch}: SearchBarProps){
    return (
        <div className="searchContainer">
            <div className="inputWrapper">
                <input
                    className="searchBar"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && onSearch()}
                    placeholder="Search books..."
                />
                <Search className="searchIcon" onClick={onSearch} />
            </div>
        </div>
    )
}
